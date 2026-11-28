import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

export default async function handler(req, res) {
    const { email } = req.query;

    if (!email) {
        return res.status(400).send('Email is required.');
    }

    try {
        const { error } = await supabase
            .from('subscribers')
            .update({ active: false })
            .eq('email', email);

        if (error) throw error;

        return res.send(`
            <div style="font-family: sans-serif; text-align: center; padding: 50px; background: #0a0a0c; color: white; height: 100vh;">
                <h1 style="color: #00f2ff;">Unsubscribed</h1>
                <p>You have been successfully removed from the Agicademia mailing list.</p>
                <a href="https://agicademia-newsletter.vercel.app" style="color: #00f2ff; text-decoration: none;">Return to Home</a>
            </div>
        `);
    } catch (error) {
        console.error('Unsubscribe error:', error);
        return res.status(500).send('Failed to unsubscribe.');
    }
}
