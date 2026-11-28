import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.SENDER_EMAIL,
        pass: process.env.SENDER_PASSWORD,
    },
});

async function test() {
    console.log("Starting local newsletter test...");
    try {
        const { data: subscribers, error: subError } = await supabase.from('subscribers').select('email').eq('active', true);
        if (subError) throw subError;
        console.log(`Found ${subscribers?.length || 0} subscribers:`, subscribers?.map(s => s.email));

        const { data: drafts } = await supabase.from('news_items').select('*').eq('status', 'draft').limit(10);
        console.log(`Found ${drafts?.length || 0} drafts.`);

        if (!drafts?.length) return console.log("No drafts, stopping.");

        const mail = {
            from: process.env.SENDER_EMAIL,
            to: process.env.SENDER_EMAIL, // Send to self for test
            subject: `[Test] ${drafts[0].title}`,
            text: `This is a test of the Agicademia Newsletter system.`
        };

        console.log("Attempting to send email...");
        const info = await transporter.sendMail(mail);
        console.log("Email sent successfully!", info.response);

    } catch (err) {
        console.error("CRITICAL ERROR:", err);
    }
}
test();
