import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import './App.css';

const sources = [
  { name: 'ArXiv', kind: 'Research papers' },
  { name: 'Hugging Face Daily Papers', kind: 'Research papers' },
  { name: 'DeepMind', kind: 'Lab updates' },
  { name: 'OpenAI', kind: 'Lab updates' },
  { name: 'Anthropic', kind: 'Lab updates' },
  { name: 'Mistral', kind: 'Lab updates' },
  { name: 'Meta Research', kind: 'Research updates' },
  { name: 'r/MachineLearning', kind: 'Community posts' },
  { name: 'Alignment Forum', kind: 'Research writing' },
  { name: 'LessWrong', kind: 'Research writing' },
  { name: 'EA Forum', kind: 'Community writing' },
  { name: 'Alignment Forum & LessWrong archives', kind: 'Older popular posts' },
  { name: 'METR', kind: 'Research reports & evaluations' },
  { name: 'Apollo Research', kind: 'Research & evaluations' },
  { name: 'Redwood Research', kind: 'Research writing' },
  { name: 'FAR.AI', kind: 'Research & evaluations' },
  { name: 'UK AI Security Institute', kind: 'Technical reports & updates' },
  { name: 'GovAI', kind: 'Governance research' },
  { name: 'Epoch AI', kind: 'Research & data' },
  { name: 'Alignment Research Center', kind: 'Research' },
];

const steps = [
  { number: '01', title: 'Collect', body: 'A scheduled GitHub Actions workflow checks a set of paper feeds, lab blogs, and research communities.' },
  { number: '02', title: 'Summarise & score', body: 'Gemini Flash Lite generates a short title, a two-sentence summary, and a 1–10 signal score for each new item.' },
  { number: '03', title: 'Filter', body: 'Items scoring 7 or higher are saved to the database. Duplicate URLs are skipped.' },
  { number: '04', title: 'Send', body: 'A daily Vercel job selects up to 10 recent qualifying items and emails the edition to active subscribers.' },
];

function SubscriptionForm() {
  const [email, setEmail] = React.useState('');
  const [status, setStatus] = React.useState('idle');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus('loading');
    try {
      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) throw new Error('Subscription failed');
      setStatus('success');
      setEmail('');
    } catch (error) {
      console.error(error);
      setStatus('error');
    }
  };

  return (
    <div className="signup-panel">
      {status === 'success' ? (
        <div className="signup-result" role="status" aria-live="polite">
          <span className="result-mark">✓</span>
          <div>
            <h3>You're on the list.</h3>
            <p>Your address has been saved. Email delivery is currently paused while sender-account access is being resolved. No editions will arrive until sending resumes.</p>
          </div>
        </div>
      ) : (
        <>
          <form className="signup-form" onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="subscriber-email">Email address</label>
            <input
              id="subscriber-email"
              type="email"
              placeholder="you@example.com"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={status === 'loading'}
            />
            <button type="submit" disabled={status === 'loading'}>
              {status === 'loading' ? 'Saving…' : 'Join the list'} <span aria-hidden="true">↗</span>
            </button>
          </form>
          {status === 'error' && <p className="form-error" role="alert">That didn't work. Please try again.</p>}
        </>
      )}
      <p className="signup-footnote">No promises of daily delivery while the sender is offline. Your address is stored in the subscriber list.</p>
    </div>
  );
}

function HomePage() {
  return (
    <div className="site-shell">
      <nav className="topbar">
        <a className="wordmark" href="#top" aria-label="Safety Papers home">
          <span className="wordmark-symbol">a.</span>
          <span>safety <i>papers</i></span>
        </a>
        <div className="topbar-links">
          <a href="#how">How it works</a>
          <a href="#sources">Sources</a>
          <a href="#subscribe" className="topbar-join">Get the email <span aria-hidden="true">↗</span></a>
        </div>
      </nav>

      <main id="top">
        <section className="hero">
          <div className="hero-copy">
            <p className="kicker"><span className="live-dot"></span> A small automated research-paper mailer</p>
            <h1>A little less<br /><em>scrolling.</em><br />A few more papers.</h1>
            <p className="hero-description">Safety Papers collects new AI research and adjacent writing, runs it through an automated summary-and-scoring step, and sends the higher-scoring finds by email.</p>
            <a className="hero-cta" href="#subscribe">Get on the mailing list <span aria-hidden="true">↓</span></a>
            <p className="hero-aside">Built from scheduled scripts, public feeds, Gemini, and a database. Not a human editorial desk.</p>
          </div>

          <div className="desk-scene" aria-label="Illustration of a paper dispatch">
            <div className="desk-note note-back"><span>FIELD NOTE 08</span><b>Less hunting.<br />More reading.</b><small>AI research, in your inbox.</small></div>
            <div className="paper-sheet">
              <div className="paper-topline"><span>SAFETY PAPERS / INBOX EDITION</span><span>01—∞</span></div>
              <div className="paper-stamp">THE<br />PAPER<br />PILE</div>
              <div className="paper-lines"><i></i><i></i><i></i><i></i></div>
              <div className="paper-bottom"><span>COLLECTED & SORTED BY CODE</span><b>↗</b></div>
            </div>
            <div className="paper-clip" aria-hidden="true"></div>
            <div className="desk-caption"><span>FIG. 01</span> A very small paper-sorting operation.</div>
            <span className="sparkle sparkle-one" aria-hidden="true">✳</span>
            <span className="sparkle sparkle-two" aria-hidden="true">✳</span>
          </div>
        </section>

        <section className="ticker" aria-label="Pipeline summary">
          <span>COLLECT</span><b>✳</b><span>SUMMARISE</span><b>✳</b><span>SCORE</span><b>✳</b><span>SEND</span><b>✳</b><span>REPEAT</span>
        </section>

        <section className="what-section section-wrap" id="how">
          <div className="section-marker"><span>01</span><span>THE MECHANISM</span></div>
          <div className="section-main">
            <div className="section-intro">
              <h2>A modest pipeline.<br /><em>Four moving parts.</em></h2>
              <p>Here's what the code currently does, without the startup pitch.</p>
            </div>
            <div className="steps-list">
              {steps.map((step) => (
                <article className="step-row" key={step.number}>
                  <span className="step-number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </article>
              ))}
            </div>
            <div className="dispatch-note">
              <span className="note-pin">↳</span>
              <p><strong>The schedule:</strong> discovery runs daily at 08:30 India time. Email dispatch is scheduled for 14:30 India time. If there are no qualifying items from the previous seven days, that day's email is skipped.</p>
            </div>
          </div>
        </section>

        <section className="sources-section section-wrap" id="sources">
          <div className="section-marker"><span>02</span><span>THE INPUTS</span></div>
          <div className="section-main">
            <div className="section-intro source-intro">
              <h2>Where the pile<br /><em>comes from.</em></h2>
              <p>These are the sources configured in the current workflow, including the first expansion wave. Some provide papers; others provide lab announcements, blog posts, or community discussions.</p>
            </div>
            <div className="source-list">
              {sources.map((source, index) => (
                <div className="source-row" key={source.name}>
                  <span className="source-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="source-name">{source.name}</span>
                  <span className="source-kind">{source.kind}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="fine-print-section">
          <div className="fine-print-doodle" aria-hidden="true">(!)</div>
          <div>
            <p className="kicker">A NOTE ON THE AUTOMATION</p>
            <h2>Useful filter.<br /><em>Not an oracle.</em></h2>
            <p>Gemini Flash Lite does the summarising and scoring. A score of 7/10 or higher is the current save threshold; it is an automated heuristic, not peer review or a reliable measure of a paper's importance. Sources can fail, feeds can be noisy, and summaries can miss context. Follow the original link before relying on a summary.</p>
            <p>The email can contain up to 10 newly collected items, plus up to two additional reads selected from previously published items. There is no public paper archive on this website at the moment.</p>
          </div>
        </section>

        <section className="subscribe-section" id="subscribe">
          <div className="subscribe-heading">
            <p className="kicker">03 / THE MAILING LIST</p>
            <h2>Want the pile<br /><em>in your inbox?</em></h2>
            <p>Leave your email address. The form saves it to the subscriber list.</p>
          </div>
          <SubscriptionForm />
          <div className="delivery-status">
            <span className="status-label"><i></i> DELIVERY PAUSED</span>
            <p>Sign-ups are being recorded, but newsletter emails are temporarily paused while access to the sender account is resolved. Subscribing now does not mean an email will be sent immediately.</p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <a className="wordmark" href="#top"><span className="wordmark-symbol">a.</span><span>safety <i>papers</i></span></a>
        <p>A small script with a fairly large reading list.</p>
        <a href="https://github.com/Vaibhav-sa30/aicademia-automated-newsletter" target="_blank" rel="noreferrer">See the code ↗</a>
      </footer>
    </div>
  );
}

export default function App() {
  return <BrowserRouter><HomePage /></BrowserRouter>;
}
