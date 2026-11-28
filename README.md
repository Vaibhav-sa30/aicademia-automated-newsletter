# 🛸 Agicademia Papers

> **Agicademia's weekly briefing on AGI, NeuroSymbolic architectures, Ethics, and the future of sentient systems.**

### 🔗 Live Newsletter
Visit and Subscribe here: **[https://agicademia-newsletter.vercel.app](https://agicademia-newsletter.vercel.app)**

---

## 🚀 Overview
Agicademia Papers is an automated, high-signal research newsletter platform. It uses a local-first AI pipeline to curate the most important breakthroughs in AI from across the internet, shortlisting them for a weekly "Dispatch."

## ✨ Key Features
- **Local AI Curation**: Uses **Llama3** (via Ollama) to analyze, score, and summarize research.
- **Multi-Source Discovery**: Automatically scrapes ArXiv, Hugging Face Daily Papers, OpenAI, and DeepMind.
- **Signal Quality Gate**: Only research with a "Signal Strength" score of 7/10 or higher is selected.
- **Automated Delivery**: A weekly cron job triggers the delivery of the top 10 items to subscribers.
- **Minimalist Design**: A premium, high-tech landing page built for speed and focus.

## 🛠️ Tech Stack
- **Frontend**: React + Vite (Vanilla CSS for premium styling)
- **Backend/Functions**: Vercel Serverless (Node.js)
- **Database**: Supabase (PostgreSQL)
- **AI Engine**: Local Llama3 (Ollama)
- **Mailing**: Nodemailer (Gmail SMTP)

## 🏗️ Project Structure
- `scripts/curate.js`: The local discovery agent (run via Windows Task Scheduler).
- `api/cron/newsletter.js`: The Vercel function that sends the weekly mail and archives it.
- `src/App.jsx`: The minimalist landing page.

---

&copy; 2026 Agicademia Venture Studio. All rights reserved.
