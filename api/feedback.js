import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

export default async function handler(req, res) {
    const { email, rating } = req.query;

    if (!email || !rating) {
        return res.status(400).send('Missing feedback data.');
    }

    try {
        // We log the feedback to a new table 'feedback'
        // If the table doesn't exist yet, we catch the error gracefully
        const { error } = await supabase
            .from('feedback')
            .insert([{ email, rating, created_at: new Date().toISOString() }]);

        if (error) {
            console.warn('Feedback table might be missing:', error.message);
            // Even if the table is missing, we want to show the user a thank you page
        }

        return res.send(`
            <div style="font-family: sans-serif; text-align: center; padding: 50px; background: #0a0a0c; color: white; height: 100vh;">
                <h1 style="color: #00f2ff;">Thank You!</h1>
                <p>We've received your feedback. Your input helps us make Agicademia better.</p>
                <div style="font-size: 50px; margin: 20px;">🚀</div>
                <a href="https://agicademia-newsletter.vercel.app" style="color: #00f2ff; text-decoration: none;">Return to Home</a>
            </div>
        `);
    } catch (error) {
        console.error('Feedback error:', error);
        return res.status(500).send('Failed to submit feedback.');
    }
}
