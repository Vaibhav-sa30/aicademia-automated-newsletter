import dotenv from 'dotenv';
dotenv.config();

// MOCK NODEMAILER BEFORE IMPORTING THE HANDLER
import nodemailer from 'nodemailer';
const originalCreateTransport = nodemailer.createTransport;
nodemailer.createTransport = function(config) {
    console.log("🔒 [MOCK] Intercepted nodemailer.createTransport");
    return {
        sendMail: async function(mailOptions) {
            console.log("\n📬 [MOCK EMAIL SENT]");
            console.log(`To: ${mailOptions.to}`);
            console.log(`Subject: ${mailOptions.subject}`);
            console.log("-----------------------------------------");
            console.log("HTML Content Excerpt (First 1500 chars):");
            console.log(mailOptions.html.substring(0, 1500));
            console.log("...");
            console.log("HTML Content Excerpt (Last 800 chars):");
            console.log(mailOptions.html.substring(mailOptions.html.length - 800));
            console.log("-----------------------------------------");
            return { response: "250 OK: Mocked success" };
        }
    };
};

async function runTest() {
    console.log("🚀 Starting full local integration test of newsletter handler...");

    const req = {};
    const res = {
        status: function(code) {
            console.log(`[STATUS] Response Code: ${code}`);
            return this;
        },
        json: function(payload) {
            console.log("[JSON] Response Payload:", JSON.stringify(payload, null, 2));
            return this;
        }
    };

    try {
        const { default: handler } = await import('./api/cron/newsletter.js');
        await handler(req, res);
    } catch (err) {
        console.error("❌ Test crashed with error:", err);
    }
}

runTest();
