import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.SENDER_EMAIL,
        pass: process.env.SENDER_PASSWORD,
    },
});

export default async function handler(req, res) {
    try {
        if (!supabaseUrl || !supabaseKey) {
            throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
        }
        if (!process.env.SENDER_EMAIL || !process.env.SENDER_PASSWORD) {
            throw new Error('Missing SENDER_EMAIL or SENDER_PASSWORD. Gmail SMTP requires a Google App Password.');
        }

        // 1. Fetch Subscribers
        const { data: subscribers, error: subError } = await supabase
            .from('subscribers')
            .select('email')
            .eq('active', true);

        if (subError) throw subError;

        if (!subscribers || subscribers.length === 0) {
            return res.status(200).json({ message: 'No active subscribers found.' });
        }

        // 2. Fetch/Prepare Dispatch Info
        const { count: editionCount, error: countError } = await supabase
            .from('editions')
            .select('*', { count: 'exact', head: true });

        if (countError) throw countError;
        const currentDispatch = (editionCount || 0) + 1;
        const dispatchTag = `Dispatch #${String(currentDispatch).padStart(3, '0')}`;

        // 3. Only include recently curated drafts; do not drain months of backlog.
        const freshnessCutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        const { data: thisWeekItems, error: weekError } = await supabase
            .from('news_items')
            .select('*')
            .eq('status', 'draft')
            .gte('created_at', freshnessCutoff)
            .order('quality_score', { ascending: false })
            .limit(10);

        if (weekError) throw weekError;
        if (!thisWeekItems || thisWeekItems.length === 0) {
            console.log('Newsletter skipped: no fresh draft items in the last 7 days.');
            return res.status(200).json({ message: 'No fresh research items. No email sent.' });
        }

        // Delivery ledger makes retries idempotent for partially delivered editions.
        const { data: previousDeliveries, error: ledgerReadError } = await supabase
            .from('newsletter_deliveries')
            .select('email')
            .eq('edition_number', currentDispatch);
        if (ledgerReadError) {
            throw new Error(`Could not read newsletter_deliveries. Apply migrations/001_newsletter_deliveries.sql first: ${ledgerReadError.message}`);
        }
        const alreadySent = new Set((previousDeliveries || []).map(row => row.email));
        const pendingSubscribers = subscribers.filter(sub => !alreadySent.has(sub.email));
        console.log(`Dispatch ${currentDispatch}: ${alreadySent.size} already sent, ${pendingSubscribers.length} remaining.`);

        // 4. Fetch "Interesting Reads" (Prefer Articles/Blogs from history)
        // First try to fetch published articles/blogs directly using type and domain filters
        let articlePool = [];
        let articleError = null;

        const result = await supabase
            .from('news_items')
            .select('*')
            .eq('status', 'published')
            .or('type.eq.article,url.ilike.%lesswrong.com%,url.ilike.%alignmentforum.org%,url.ilike.%effectivealtruism.org%')
            .order('quality_score', { ascending: false })
            .limit(20);

        if (result.error && result.error.code === '42703') {
            console.warn("⚠️ Column 'type' does not exist in your database yet. Retrying interesting reads query using URL filters only...");
            const fallbackResult = await supabase
                .from('news_items')
                .select('*')
                .eq('status', 'published')
                .or('url.ilike.%lesswrong.com%,url.ilike.%alignmentforum.org%,url.ilike.%effectivealtruism.org%')
                .order('quality_score', { ascending: false })
                .limit(20);
            articlePool = fallbackResult.data || [];
            articleError = fallbackResult.error;
        } else {
            articlePool = result.data || [];
            articleError = result.error;
        }

        if (articleError) throw articleError;

        // Clean text function to strip AI fillers and JSON artifacts
        const cleanText = (text) => {
            if (!text) return "";
            return text
                .replace(/^["'\[]+|["'\]]+$/g, '')
                .replace(/","|", "/g, ' ')
                .replace(/^Here's a summary.*?:/i, '')
                .replace(/^In this paper, researchers/i, 'Researchers')
                .trim();
        };

        let interestingReads = [];
        if (articlePool && articlePool.length >= 2) {
            // Select 2 random articles from the pool of top articles
            interestingReads = articlePool
                .sort(() => 0.5 - Math.random())
                .slice(0, 2);
        } else {
            // Fallback: Fetch general published items if not enough articles are available
            const { data: generalPool, error: generalError } = await supabase
                .from('news_items')
                .select('*')
                .eq('status', 'published')
                .order('quality_score', { ascending: false })
                .limit(40);

            if (generalError) throw generalError;

            interestingReads = (generalPool || [])
                .sort(() => 0.5 - Math.random())
                .slice(0, 2);
        }

        // Fallback: If still empty
        if (!interestingReads || interestingReads.length === 0) {
            const { data: fallback } = await supabase
                .from('news_items')
                .select('*')
                .order('quality_score', { ascending: false })
                .limit(2);
            if (fallback) interestingReads.push(...fallback);
        }

        const newsletterContent = {
            title: "", // Clean header
            dispatch: dispatchTag,
            date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            thisWeek: thisWeekItems.map(item => ({
                topic: item.topic || 'Research',
                source: item.source_name || '',
                title: item.title,
                excerpt: cleanText(item.summary),
                url: item.url,
                id: item.id
            })),
            interestingReads: interestingReads.map(item => ({
                topic: item.topic || 'Archive',
                source: item.source_name || '',
                title: item.title,
                excerpt: cleanText(item.summary),
                url: item.url
            }))
        };

        // 5. Send Emails
        const emailPromises = pendingSubscribers.map(async sub => {
            const htmlBody = `
        <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0c; color: #ffffff; padding: 40px; border-radius: 20px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <h1 style="color: #00f2ff; letter-spacing: 2px; margin: 0;">AGICADEMIA</h1>
            <span style="color: #00f2ff; font-weight: bold; font-size: 14px; opacity: 0.8;">${newsletterContent.dispatch}</span>
          </div>
          <p style="color: #a0a0a5; text-transform: uppercase; font-size: 12px; letter-spacing: 1px; margin-top: 5px;">${newsletterContent.date}</p>
          <hr style="border: 0; border-top: 1px solid rgba(255,255,255,0.1); margin: 20px 0;">
          
          <h4 style="color: #00f2ff; text-transform: uppercase; letter-spacing: 2px; font-size: 14px; margin-top: 30px;">TODAY</h4>
          ${newsletterContent.thisWeek.length > 0 ? newsletterContent.thisWeek.map(item => `
            <div style="margin-bottom: 20px; padding: 20px; background: rgba(255,255,255,0.03); border-radius: 12px; border: 1px solid rgba(255,255,255,0.1);">
              <span style="color: #00f2ff; font-weight: bold; font-size: 11px; text-transform: uppercase;">${item.topic}</span><span style="color: #a0a0a5; font-size: 11px; margin-left: 8px;">${item.source}</span>
              <h3 style="margin: 10px 0; color: #ffffff; font-size: 18px;">${item.title}</h3>
              <p style="color: #a0a0a5; font-size: 14px; line-height: 1.5;">${item.excerpt}</p>
              <a href="${item.url}" style="color: #00f2ff; text-decoration: none; font-size: 12px; font-weight: bold;">Read Paper →</a>
            </div>
          `).join('') : '<p style="color: #a0a0a5;">No new papers today. Scouting for the next breakthrough...</p>'}

          <h4 style="color: #a0a0a5; text-transform: uppercase; letter-spacing: 2px; font-size: 14px; margin-top: 40px;">INTERESTING READS</h4>
          ${newsletterContent.interestingReads.map(item => `
            <div style="margin-bottom: 20px; padding: 15px; border-left: 3px solid #00f2ff; background: rgba(255,255,255,0.01);">
              <div style="color: #a0a0a5; font-size: 10px; text-transform: uppercase; letter-spacing: 1px;">${item.source || item.topic}</div><h3 style="margin: 4px 0 0; color: #ffffff; font-size: 16px;">${item.title}</h3>
              <p style="color: #a0a0a5; font-size: 13px; margin: 5px 0;">${item.excerpt.substring(0, 100)}...</p>
              <a href="${item.url}" style="color: #00f2ff; text-decoration: none; font-size: 11px;">View →</a>
            </div>
          `).join('')}
          
          <div style="margin-top: 40px; text-align: center; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 20px;">
            <p style="color: #a0a0a5; font-size: 13px;">How was today's dispatch?</p>
            <div style="margin: 15px 0;">
              <a href="https://agicademia-newsletter.vercel.app/api/feedback?email=${sub.email}&rating=great" style="color: #00f2ff; text-decoration: none; margin: 0 10px; font-weight: bold;">🔥 Great</a>
              <a href="https://agicademia-newsletter.vercel.app/api/feedback?email=${sub.email}&rating=ok" style="color: #a0a0a5; text-decoration: none; margin: 0 10px;">😐 OK</a>
              <a href="https://agicademia-newsletter.vercel.app/api/feedback?email=${sub.email}&rating=bad" style="color: #a0a0a5; text-decoration: none; margin: 0 10px;">👎 Needs work</a>
            </div>
            <p style="color: #a0a0a5; font-size: 11px; margin-top: 30px;">
              You're receiving this because you subscribed to Agicademia Papers.
              <br/>
              <a href="https://agicademia-newsletter.vercel.app/api/unsubscribe?email=${sub.email}" style="color: #00f2ff; text-decoration: none;">Unsubscribe</a>
            </p>
          </div>
        </div>
      `;

            await transporter.sendMail({
                from: `"Agicademia" <${process.env.SENDER_EMAIL}>`,
                to: sub.email,
                subject: `[Paper] ${newsletterContent.thisWeek[0].title}`,
                html: htmlBody,
            });

            const { error: ledgerWriteError } = await supabase
                .from('newsletter_deliveries')
                .insert({ edition_number: currentDispatch, email: sub.email });
            if (ledgerWriteError) {
                throw new Error(`Email sent to ${sub.email}, but delivery ledger write failed: ${ledgerWriteError.message}`);
            }
        });

        const deliveryResults = await Promise.allSettled(emailPromises);
        const failedDeliveries = deliveryResults.filter(result => result.status === 'rejected');
        if (failedDeliveries.length > 0) {
            failedDeliveries.forEach((result, index) => {
                console.error(`Email delivery failed (subscriber index ${index}):`, result.reason?.message || result.reason);
            });
            throw new Error(`Email delivery incomplete: ${failedDeliveries.length} of ${pendingSubscribers.length} remaining sends failed. Successful sends are recorded and will not be repeated on retry.`);
        }

        // 6. Archive the edition and mark items as published
        if (newsletterContent.thisWeek.length > 0) {
            const itemIds = newsletterContent.thisWeek.map(item => item.id);

            // Log to archives
            const { error: archiveError } = await supabase
                .from('editions')
                .insert({
                    edition_number: currentDispatch,
                    title: newsletterContent.thisWeek[0].title,
                    content: [...newsletterContent.thisWeek, ...newsletterContent.interestingReads]
                });
            if (archiveError) throw new Error(`Edition archive failed after delivery: ${archiveError.message}`);

            // Mark papers as published only after every subscriber was sent the edition.
            const { error: publishError } = await supabase
                .from('news_items')
                .update({ status: 'published' })
                .in('id', itemIds);
            if (publishError) throw new Error(`Could not mark emailed items as published: ${publishError.message}`);
        }

        return res.status(200).json({ message: `Newsletter sent to ${subscribers.length} active subscribers (${alreadySent.size} previously delivered in this dispatch). (${dispatchTag} archived)` });
    } catch (error) {
        console.error('Newsletter cron error:', error.message || error);
        const isAuthError = error.code === 'EAUTH' || error.responseCode === 534 || /Invalid login|WebLoginRequired/i.test(error.message || '');
        return res.status(isAuthError ? 503 : 500).json({
            error: isAuthError
                ? 'Gmail rejected SMTP authentication. Update SENDER_PASSWORD in Vercel with a valid Google App Password.'
                : 'Failed to send newsletter.',
            detail: error.message || 'Unknown error'
        });
    }
}
