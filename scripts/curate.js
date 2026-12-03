import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fetch from 'node-fetch';
import { waveOneSources, fetchWaveOneSource } from './source-registry.js';

dotenv.config();

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const GEMINI_API_KEY = process.env.GOOGLE_API_KEY;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${GEMINI_API_KEY}`;

// High-signal AI Topic Keywords
const TOPICS = {
    AGI: ['artificial general intelligence', 'agi', 'cognitive architecture', 'reasoning', 'sentience'],
    RAI: ['responsible ai', 'ai ethics', 'fairness', 'transparency', 'bias', 'Machine Unlearning'],
    Safety: [
        'ai safety', 'alignment', 'robustness', 'governance', 'risk', 
        'Mechanistic Interpretability', 'scalable oversight', 'alignment tax',
        'Superalignment', 'Constitutional AI', 'RLHF', 'adversarial robustness',
        'Circuit Discovery', 'Cooperative AI', 'Agency', 'Deception', 'World Models',
        'Eliciting Latent Knowledge', 'Red Teaming', 'Safety Benchmarks'
    ],
    Philosophy: ['philosophy', 'consciousness', 'psychology', 'cognitive science', 'ethics']
};

/**
 * Helper to sleep/wait
 */
const sleep = (ms) => new Promise(res => setTimeout(res, ms));

/**
 * Curates an item using Google Gemini Flash Lite
 */
async function curateWithGemini(title, content, type = 'paper', retryCount = 0) {
    console.log(`✨ Gemini Curating: ${title.substring(0, 50)}...`);

    if (!GEMINI_API_KEY) {
        throw new Error('MISSING GOOGLE_API_KEY in .env');
    }

    try {
        const response = await fetch(GEMINI_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: `You are an expert AI Research Curator for "Safety Papers". 
                        Analyze the following ${type} and provide a high-signal summary and precision quality score.

                        CRITICAL TONE RULES:
                        - NO intro/outro sentences (Never say "Here is a summary" or "The authors find").
                        - NO filler words. Start immediately with the action.
                        - Use active verbs (e.g., "Researchers introduce..." instead of "A summary of...").
                        - Sound like a technical peer, not an assistant.

                        SCORING CRITERIA (Be Stingy):
                        - 9-10: Truly revolutionary, generational breakthroughs (e.g., AlphaGo level).
                        - 7-8: High-impact research, major new models, or significant paradigm shifts.
                        - 5-6: Interesting, useful improvements, but routine.
                        - 1-4: Incremental updates, noise, or low-signal marketing news.
                        Most items should receive a 4-6. Only the absolute weekly highlights exceed 7.

                        OUTPUT FORMAT:
                        Return ONLY a raw JSON object (no markdown blocks, no prefix) with these keys: 
                        "punchy_title" (max 8 words), "summary" (exactly 2 concise, engaging sentences), "signal_score" (number 1-10).

                        Article to Analyze:
                        Title: ${title}
                        Abstract/Content: ${content}`
                    }]
                }]
            })
        });

        const data = await response.json();

        if (data.error) {
            const errorMsg = data.error.message || '';
            const isRateLimit = errorMsg.toLowerCase().includes('quota') || response.status === 429;
            const isHighDemand = response.status === 503 || errorMsg.toLowerCase().includes('high demand') || data.error.code === 503;

            if (isRateLimit || isHighDemand) {
                if (retryCount < 3) {
                    const matchRetry = errorMsg.match(/retry in ([0-9.]+)s/i);
                    const suggestedSeconds = matchRetry ? Math.ceil(parseFloat(matchRetry[1])) + 2 : null;
                    const waitTime = suggestedSeconds ? suggestedSeconds * 1000 : (retryCount + 1) * 15000;

                    console.log(`⏳ ${isHighDemand ? 'Server high demand' : 'Rate limited'}. Retrying in ${waitTime / 1000}s... (Attempt ${retryCount + 1}/3)`);
                    await sleep(waitTime);
                    return curateWithGemini(title, content, type, retryCount + 1);
                }
            }
            throw new Error(data.error.message);
        }

        const rawJsonText = data.candidates[0].content.parts[0].text.replace(/```json|```/g, '').trim();
        const result = JSON.parse(rawJsonText);

        return {
            ...result,
            signal_score: parseInt(result.signal_score) || 5
        };
    } catch (e) {
        console.error('Gemini Curation Error:', e.message);
        throw new Error(`Gemini curation failed: ${e.message}`);
    }
}

/**
 * Source: ArXiv API
 */
async function fetchArXiv() {
    console.log('📡 Fetching ArXiv...');
    const query = encodeURIComponent('(all:ai OR all:agi OR all:ethics)');
    const url = `https://export.arxiv.org/api/query?search_query=${query}&start=0&max_results=10&sortBy=submittedDate&sortOrder=descending`;
    const response = await fetch(url, { headers: { 'User-Agent': 'AgicademiaCurator/1.0 (research newsletter)' } });
    if (!response.ok) throw new Error(`ArXiv returned HTTP ${response.status}`);
    const xml = await response.text();
    const entries = xml.split('<entry>').slice(1).map(entry => '<entry>' + entry.split('</entry>')[0]);
    const readTag = (entry, tag) => {
        const match = entry.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`));
        return match ? match[1].replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim() : '';
    };
    return entries.map(entry => ({
        title: readTag(entry, 'title'),
        content: readTag(entry, 'summary'),
        url: readTag(entry, 'id'),
        date: readTag(entry, 'published'),
        type: 'paper'
    })).filter(item => item.title && item.content && item.url);
}

/**
 * Source: Hugging Face Daily Papers API
 */
async function fetchHuggingFace() {
    console.log('📡 Fetching Hugging Face Daily Papers...');
    try {
        const response = await fetch('https://huggingface.co/api/daily_papers');
        const data = await response.json();
        return data.slice(0, 8).map(paper => ({
            title: paper.paper.title,
            content: paper.paper.summary || "Daily trending paper on Hugging Face.",
            url: `https://huggingface.co/papers/${paper.paper.id}`,
            date: new Date().toISOString(),
            type: 'paper'
        }));
    } catch (e) {
        console.error('HF Fetch Error:', e.message);
        return [];
    }
}

/**
 * Source: DeepMind Blog (RSS)
 */
async function fetchDeepMind() {
    console.log('📡 Fetching DeepMind Blog...');
    try {
        const response = await fetch('https://deepmind.google/blog/rss.xml');
        const text = await response.text();
        const items = text.split('<item>').slice(1, 5);
        return items.map(item => {
            const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/);
            const descMatch = item.match(/<description>([\s\S]*?)<\/description>/);
            const linkMatch = item.match(/<link>([\s\S]*?)<\/link>/);
            const dateMatch = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);

            return {
                title: titleMatch ? titleMatch[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : "DeepMind Breakthrough",
                content: descMatch ? descMatch[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : "Latest update from Google DeepMind.",
                url: linkMatch ? linkMatch[1].trim() : "https://deepmind.google/blog/",
                date: dateMatch ? dateMatch[1].trim() : new Date().toISOString(),
                type: 'news'
            };
        });
    } catch (e) {
        console.error('DeepMind Fetch Error:', e.message);
        return [];
    }
}

/**
 * Source: OpenAI News (Manual Fetch)
 */
async function fetchOpenAI() {
    console.log('📡 Fetching OpenAI News...');
    try {
        const response = await fetch('https://openai.com/news/');
        const html = await response.text();
        const matches = [...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>[\s\S]*?<a[^>]*href="(\/news\/[^"]+)"/g)].slice(0, 3);

        return matches.map(m => ({
            title: m[1].replace(/<[^>]+>/g, '').trim(),
            content: "Official update from OpenAI News.",
            url: `https://openai.com${m[2]}`,
            date: new Date().toISOString(),
            type: 'news'
        }));
    } catch (e) {
        console.error('OpenAI Fetch Error:', e.message);
        return [];
    }
}

/**
 * Source: Anthropic News (Manual Scrape)
 */
async function fetchAnthropic() {
    console.log('📡 Fetching Anthropic News...');
    try {
        const response = await fetch('https://www.anthropic.com/news');
        const html = await response.text();
        const matches = [...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>[\s\S]*?<a[^>]*href="(\/news\/[^"]+)"/g)].slice(0, 3);

        return matches.map(m => ({
            title: m[1].replace(/<[^>]+>/g, '').trim(),
            content: "New release/research from Anthropic.",
            url: `https://www.anthropic.com${m[2]}`,
            date: new Date().toISOString(),
            type: 'news'
        }));
    } catch (e) {
        console.error('Anthropic Fetch Error:', e.message);
        return [];
    }
}

/**
 * Source: Mistral AI Blog (Manual Scrape)
 */
async function fetchMistral() {
    console.log('📡 Fetching Mistral AI News...');
    try {
        const response = await fetch('https://mistral.ai/news/');
        const html = await response.text();
        const matches = [...html.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>[\s\S]*?<a[^>]*href="(\/news\/[^"]+)"/g)].slice(0, 3);

        return matches.map(m => ({
            title: m[1].replace(/<[^>]+>/g, '').trim(),
            content: "Frontier model update from Mistral AI.",
            url: `https://mistral.ai${m[2]}`,
            date: new Date().toISOString(),
            type: 'news'
        }));
    } catch (e) {
        console.error('Mistral Fetch Error:', e.message);
        return [];
    }
}

/**
 * Source: Meta Research Blog (RSS)
 */
async function fetchMeta() {
    console.log('📡 Fetching Meta Research...');
    try {
        const response = await fetch('https://research.facebook.com/feed');
        const text = await response.text();
        const items = text.split('<item>').slice(1, 5);
        return items.map(item => ({
            title: item.match(/<title>([\s\S]*?)<\/title>/)[1].trim().replace(/<!\[CDATA\[|\]\]>/g, ''),
            content: "Fundamental AI research from Meta FAIR.",
            url: item.match(/<link>([\s\S]*?)<\/link>/)[1].trim(),
            date: item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)[1].trim(),
            type: 'paper'
        }));
    } catch (e) {
        console.error('Meta Fetch Error:', e.message);
        return [];
    }
}

/**
 * Source: Reddit r/MachineLearning (Top of Day)
 */
async function fetchReddit() {
    console.log('📡 Fetching Reddit r/MachineLearning...');
    try {
        // Reddit RSS requires a User-Agent
        const response = await fetch('https://www.reddit.com/r/MachineLearning/top/.rss?t=day', {
            headers: { 'User-Agent': 'AgicademiaCurator/1.0' }
        });
        const text = await response.text();
        const items = text.split('<entry>').slice(1, 6);
        return items.map(item => {
            const title = item.match(/<title>([\s\S]*?)<\/title>/)[1].trim();
            const url = item.match(/<link[^>]*href="([^"]+)"/)[1];
            return {
                title,
                content: `Trending community research discussion: ${title}`,
                url,
                date: new Date().toISOString(),
                type: 'news'
            };
        });
    } catch (e) {
        console.error('Reddit Fetch Error:', e.message);
        return [];
    }
}

/**
 * Source: AI Alignment Forum (RSS)
 */
async function fetchAlignmentForum() {
    console.log('📡 Fetching Alignment Forum...');
    try {
        const response = await fetch('https://www.alignmentforum.org/feed.xml?view=top&karmaThreshold=50');
        const text = await response.text();
        const items = text.split('<item>').slice(1, 5);
        return items.map(item => ({
            title: item.match(/<title>([\s\S]*?)<\/title>/)[1].trim().replace(/<!\[CDATA\[|\]\]>/g, ''),
            content: "Technical AI safety/alignment discussion.",
            url: item.match(/<link>([\s\S]*?)<\/link>/)[1].trim(),
            date: item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)[1].trim(),
            type: 'article'
        }));
    } catch (e) {
        console.error('Alignment Forum Error:', e.message);
        return [];
    }
}

/**
 * Source: LessWrong (RSS Curated)
 */
async function fetchLessWrong() {
    console.log('📡 Fetching LessWrong...');
    try {
        const response = await fetch('https://www.lesswrong.com/feed.xml?view=curated');
        const text = await response.text();
        const items = text.split('<item>').slice(1, 5);
        return items.map(item => ({
            title: item.match(/<title>([\s\S]*?)<\/title>/)[1].trim().replace(/<!\[CDATA\[|\]\]>/g, ''),
            content: "Epistemic and technical AI discourse.",
            url: item.match(/<link>([\s\S]*?)<\/link>/)[1].trim(),
            date: item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)[1].trim(),
            type: 'article'
        }));
    } catch (e) {
        console.error('LessWrong Error:', e.message);
        return [];
    }
}

/**
 * Source: EA Forum (RSS Curated)
 */
async function fetchEAForum() {
    console.log('📡 Fetching EA Forum...');
    try {
        const response = await fetch('https://forum.effectivealtruism.org/feed.xml?view=curated');
        const text = await response.text();
        const items = text.split('<item>').slice(1, 5);
        return items.map(item => {
            const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/);
            const linkMatch = item.match(/<link>([\s\S]*?)<\/link>/);
            const dateMatch = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);

            return {
                title: titleMatch ? titleMatch[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : "EA Forum Article",
                content: "Discourse on effective altruism, global priorities, and AI safety.",
                url: linkMatch ? linkMatch[1].trim() : "https://forum.effectivealtruism.org",
                date: dateMatch ? dateMatch[1].trim() : new Date().toISOString(),
                type: 'article'
            };
        });
    } catch (e) {
        console.error('EA Forum Error:', e.message);
        return [];
    }
}

/**
 * Source: AI Safety Classics (Alignment Forum / LessWrong Top All Time)
 */
async function fetchClassics() {
    console.log('📡 Fetching AI Safety Classics...');
    const sources = [
        'https://www.alignmentforum.org/feed.xml?view=top&karmaThreshold=500',
        'https://www.lesswrong.com/feed.xml?view=top&karmaThreshold=500'
    ];
    
    let allClassics = [];
    for (const url of sources) {
        try {
            const response = await fetch(url);
            const text = await response.text();
            const items = text.split('<item>').slice(1, 10);
            const parsed = items.map(item => ({
                title: item.match(/<title>([\s\S]*?)<\/title>/)[1].trim().replace(/<!\[CDATA\[|\]\]>/g, ''),
                content: "Classic, high-impact technical discourse from the archives.",
                url: item.match(/<link>([\s\S]*?)<\/link>/)[1].trim(),
                date: item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)[1].trim(),
                type: 'article'
            }));
            allClassics = [...allClassics, ...parsed];
        } catch (e) {
            console.error(`Classic Fetch Error for ${url}:`, e.message);
        }
    }
    return allClassics;
}

async function run() {
    console.log('🚀 Starting Agicademia Gemini-Powered High-Signal Scraper...');

    // 1. Gather all potential sources
    const sources = [
        ['ArXiv', fetchArXiv],
        ['Hugging Face', fetchHuggingFace],
        ['DeepMind', fetchDeepMind],
        ['OpenAI', fetchOpenAI],
        ['Anthropic', fetchAnthropic],
        ['Mistral', fetchMistral],
        ['Meta', fetchMeta],
        ['Reddit', fetchReddit],
        ['Alignment Forum', fetchAlignmentForum],
        ['LessWrong', fetchLessWrong],
        ['EA Forum', fetchEAForum],
        ['AI Safety Classics', fetchClassics],
        ...waveOneSources.map(source => [source.name, () => fetchWaveOneSource(source)])
    ];
    const sourceResults = await Promise.allSettled(sources.map(([, fetcher]) => fetcher()));
    const allDrafts = [];
    sourceResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
            console.log(`✓ ${sources[index][0]}: ${result.value.length} items`);
            allDrafts.push(...result.value);
        } else {
            console.error(`✗ ${sources[index][0]} failed:`, result.reason?.message || result.reason);
        }
    });

    // Persist Wave 1 source health so broken feeds are visible across runs.
    const waveOneStartIndex = sources.length - waveOneSources.length;
    const sourceHealthRows = waveOneSources.map((source, index) => {
        const result = sourceResults[waveOneStartIndex + index];
        return {
            source_name: source.name,
            source_url: source.url,
            status: result?.status === 'fulfilled' ? 'success' : 'error',
            item_count: result?.status === 'fulfilled' ? result.value.length : 0,
            error_message: result?.status === 'rejected'
                ? String(result.reason?.message || result.reason).slice(0, 1000)
                : null
        };
    });
    const { error: healthLogError } = await supabase
        .from('source_fetch_logs')
        .insert(sourceHealthRows);
    if (healthLogError) {
        console.warn('Source health log was not saved. Apply migrations/003_source_fetch_logs.sql:', healthLogError.message);
    }

    console.log(`🔍 Found ${allDrafts.length} potential items. Deduplicating...`);
    const finalizedItems = [];

    for (const item of allDrafts) {
        // Deduplicate against database
        const { data: existing, error: lookupError } = await supabase
            .from('news_items')
            .select('id')
            .eq('url', item.url)
            .maybeSingle();

        if (lookupError) {
            console.error(`Database lookup failed for ${item.url}:`, lookupError.message);
            continue;
        }
        if (existing) continue;

        // Categorize by keywords
        let topic = 'AI';
        for (const [key, keywords] of Object.entries(TOPICS)) {
            if (keywords.some(k => item.title.toLowerCase().includes(k.toLowerCase()) ||
                item.content.toLowerCase().includes(k.toLowerCase()))) {
                topic = key;
                break;
            }
        }

        // Curate with Gemini
        let curated;
        try {
            curated = await curateWithGemini(item.title, item.content, item.type);
        } catch (error) {
            console.error(`Skipping item after curation failure (${item.title}):`, error.message);
            await sleep(4000);
            continue;
        }

        // Quality Gate: Only save items with high signal score
        if (curated.signal_score >= 7) {
            console.log(`✅ HIGH SIGNAL (${curated.signal_score}/10): ${curated.punchy_title}`);
            const itemToSave = {
                title: curated.punchy_title,
                source_name: item.source_name || null,
                source_url: item.source_url || null,
                url: item.url,
                summary: curated.summary,
                topic,
                published_at: item.date,
                status: 'draft',
                quality_score: curated.signal_score,
                type: item.type
            };
            finalizedItems.push(itemToSave);

            // Save immediately so newly curated papers are never lost if interrupted
            try {
                let { error: saveErr } = await supabase
                    .from('news_items')
                    .upsert([itemToSave], { onConflict: 'url' });

                if (saveErr && saveErr.code === '42703') {
                    const { source_name, source_url, ...withoutSourceMetadata } = itemToSave;
                    let retry = await supabase.from('news_items').upsert([withoutSourceMetadata], { onConflict: 'url' });
                    if (retry.error && retry.error.code === '42703') {
                        const { type, ...legacyCompatible } = withoutSourceMetadata;
                        retry = await supabase.from('news_items').upsert([legacyCompatible], { onConflict: 'url' });
                    }
                    saveErr = retry.error;
                    if (!saveErr) console.warn('Saved without some optional metadata; apply migrations 002 and the type-column setup to retain full provenance.');
                }

                if (saveErr) {
                    console.warn(`⚠️ Save error for "${curated.punchy_title}":`, saveErr.message);
                } else {
                    console.log(`💾 Saved to Supabase: "${curated.punchy_title}"`);
                }
            } catch (err) {
                console.warn(`⚠️ Save exception:`, err.message);
            }
        } else {
            console.log(`⏭️ LOW SIGNAL (${curated.signal_score}/10): ${item.title.substring(0, 30)}...`);
        }

        // Proactive cooldown between requests (4 seconds = 15 RPM)
        await sleep(4000);
    }

    console.log(JSON.stringify({
        event: 'curation_complete',
        sourcesAttempted: sources.length,
        waveOneSourcesAttempted: waveOneSources.length,
        candidatesFetched: allDrafts.length,
        highSignalCandidates: finalizedItems.length
    }));

}

run().catch(error => {
    console.error('Fatal curation run error:', error);
    process.exitCode = 1;
});
