import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useParams, useLocation } from 'react-router-dom';
import './App.css';

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const Hero = () => (
  <header className="hero section animate-fade-in">
    <div className="hero-content">
      <h1 className="hero-title">
        The AI <span className="gradient-text">Research</span> Frontier
      </h1>
      <p className="hero-subtitle">
        Agicademia's daily briefing on AGI, NeuroSymbolic architectures, Ethics, and the future of sentient systems.
      </p>
      <div className="hero-actions">
        <a href="#subscribe" className="btn btn-primary">Join the Frontier</a>
        <a href="#topics" className="btn btn-secondary">Explore Topics</a>
      </div>
    </div>
    <div className="hero-viz">
      <img src="/assets/doodle_hero.png" alt="AI Doodle Visualization" className="hero-img" />
      <div className="glow-effect"></div>
    </div>
  </header>
);

const TopicCard = ({ title, icon, description, image, link }) => (
  <Link to={link || "#"} className="topic-card">
    <div className="topic-card-img-container">
      <img src={image} alt={title} className="topic-card-img" />
    </div>
    <div className="topic-card-content">
      <h3>{title}</h3>
      <p>{description}</p>
      <div className="read-article">Read Article &rarr;</div>
    </div>
  </Link>
);

const researchArticles = {
  "agi": {
    title: "AGI: The Final Frontier",
    subtitle: "Mapping the architectural pathways to Artificial General Intelligence.",
    content: `
      <p>Artificial General Intelligence (AGI) represents the holy grail of computer science: a machine that can understand, learn, and apply its intelligence across any intellectual task that a human can.</p>
      <h3>Our Approach</h3>
      <p>At Agicademia, we investigate the convergence of recursive self-improvement and cross-domain knowledge transfer. Our research focuses on cognitive architectures that move beyond simple pattern recognition toward causal understanding and long-term planning.</p>
      <h3>Key Research Areas</h3>
      <ul>
        <li>Recursive Self-Improvement Loops</li>
        <li>Cross-Domain Knowledge Transfer</li>
        <li>Causal Reasoning in Neural Networks</li>
      </ul>
    `
  },
  "neurosymbolic": {
    title: "NeuroSymbolic Synthesis",
    subtitle: "Merging deep learning with structured symbolic reasoning.",
    content: `
      <p>The divide between connectionist (neural) and symbolic (logical) AI has long defined the field. NeuroSymbolic AI seeks to bridge this gap, combining the learning power of deep networks with the transparency and reliability of symbolic logic.</p>
      <h3>The Hybrid Advantage</h3>
      <p>Our lab develops architectures where neural perception creates high-level abstractions that are then manipulated by symbolic reasoners. This approach allows for data-efficient learning and human-interpretable decision-making.</p>
    `
  },
  "responsible-ai": {
    title: "Responsible Intelligence",
    subtitle: "Frameworks for ethics, fairness, and verifiable transparency.",
    content: `
      <p>As AI systems become more autonomous, the need for ethical alignment grows paramount. Responsible AI isn't just a constraint; it's a fundamental requirement for the sustained development of machine intelligence.</p>
      <h3>Proactive Ethics</h3>
      <p>We work on "Policy-as-Code" implementations, ensuring that safety and fairness constraints are embedded at the architectural level, rather than added as post-hoc filters.</p>
    `
  },
  "philosophy-ai": {
    title: "Psychology of Synthetic Minds",
    subtitle: "Exploring the cognitive frontiers and existential implications.",
    content: `
      <p>What does it mean for a machine to 'think'? Is phenomenology possible in silicon? These aren't just academic questions anymore; they are critical to understanding the systems we are building.</p>
      <h3>Cognitive Frontiers</h3>
      <p>Our research intersects cognitive psychology and computer science to explore emergent properties in large-scale transformers and the potential for synthetic consciousness.</p>
    `
  },
  "safety-governance": {
    title: "Safe Intelligence & Global Governance",
    subtitle: "Advancing alignment research and building robust regulatory frameworks.",
    content: `
      <p>AI Safety is an engineering challenge of unprecedented scale. Global governance is the political challenge that follows. We bridge these two worlds to ensure that the path to AGI is both safe and beneficial for humanity.</p>
      <h3>Alignment Research</h3>
      <p>We focus on scalable oversight and mechanistic interpretability, aiming to make deep learning models transparent enough to be safely governed.</p>
    `
  },
  "scientific-ai": {
    title: "AI for Scientific Discovery",
    subtitle: "Pioneering machine intelligence to accelerate the fundamental sciences.",
    content: `
      <p>AI is transforming the pace of scientific discovery. From protein folding to weather prediction and new material synthesis, machine intelligence is becoming the most powerful instrument in the scientist's toolkit.</p>
      <h3>Pioneering discovery</h3>
      <p>At Agicademia, we build specialized models for molecular dynamics and fundamental physics, accelerating the time-to-insight for researchers globally.</p>
    `
  }
};

const ArticlePage = () => {
  const { slug } = useParams();
  const article = researchArticles[slug];

  if (!article) {
    return (
      <div className="container section animate-fade-in" style={{ textAlign: 'center' }}>
        <h2>Article Not Found</h2>
        <Link to="/" className="btn btn-secondary" style={{ marginTop: '2rem' }}>Back to Reality</Link>
      </div>
    );
  }

  return (
    <article className="article-page section animate-fade-in">
      <div className="container">
        <Link to="/" className="back-link">&larr; Back to Research Areas</Link>
        <header className="article-header">
          <h1 className="gradient-text">{article.title}</h1>
          <p className="article-subtitle">{article.subtitle}</p>
        </header>
        <div className="article-content" dangerouslySetInnerHTML={{ __html: article.content }} />
        <div className="article-footer">
          <p>By Agicademia Research Lab &bull; Published April 2026</p>
        </div>
      </div>
    </article>
  );
};

const Topics = () => {
  const topics = [
    {
      title: "AGI",
      description: "Mapping the architectural pathways to Artificial General Intelligence and post-human intelligence.",
      image: "/assets/doodle_agi.png",
      link: "/research/agi"
    },
    {
      title: "NeuroSymbolic AI",
      description: "Investigating the synthesis of deep learning with structured symbolic reasoning systems.",
      image: "/assets/doodle_neurosymbolic.png",
      link: "/research/neurosymbolic"
    },
    {
      title: "Responsible AI",
      description: "Developing frameworks for ethics, fairness, and verifiable transparency in machine intelligence.",
      image: "/assets/doodle_responsible_ai.png",
      link: "/research/responsible-ai"
    },
    {
      title: "Philosophy & Psychology of AI",
      description: "Exploring the cognitive frontiers and existential implications of synthetic consciousness.",
      image: "/assets/doodle_philosophy_psychology.png",
      link: "/research/philosophy-ai"
    },
    {
      title: "AI Safety & Governance",
      description: "Advancing alignment research and building robust regulatory frameworks for risk mitigation.",
      image: "/assets/doodle_safety_governance.png",
      link: "/research/safety-governance"
    },
    {
      title: "Scientific AI",
      description: "Pioneering machine intelligence to accelerate discovery across biology and fundamental physics.",
      image: "/assets/doodle_scientific_ai.png",
      link: "/research/scientific-ai"
    }
  ];

  return (
    <section id="topics" className="section container">
      <h2 className="section-title">Foundational Pieces</h2>
      <p className="section-description">
        Agicademia is a research lab dedicated to investigating the frontiers of intelligence.
        Our work is built upon six foundational research domains, each exploring a critical
        nexus between deep learning, human cognition, and the future of science.
      </p>
      <div className="topics-grid">
        {topics.map((topic, i) => (
          <TopicCard key={i} {...topic} />
        ))}
      </div>
    </section>
  );
};

const ContributePage = () => {
  const repos = [
    {
      name: "The Concept Vault",
      description: "Foundational repository for AGI conceptual frameworks and semantic mapping.",
      link: "https://github.com/agicademia/concept-vault",
      ways: [
        "Propose new formal ontologies for cognitive architectures",
        "Contribute research notes on cross-domain knowledge transfer",
        "Help map existing LLM benchmarks to AGI milestones"
      ]
    },
    {
      name: "RaiFlow",
      description: "A robust 'Policy-to-Code' framework for secure and ethical RAG applications.",
      link: "https://github.com/agicademia/raiflow",
      ways: [
        "Implement new safety constraints as YAML policies",
        "Optimize the retrieval engine for lower latency and better privacy",
        "Create documentation for industry-standard compliance audits"
      ]
    },
    {
      name: "NiuSy",
      description: "An advanced framework for NeuroSymbolic synthesis and hybrid AI architectures.",
      link: "https://github.com/agicademia/niusy",
      ways: [
        "Develop logic reasoner plugins (Datalog, Prolog)",
        "Optimize the neural-to-symbolic abstraction layer",
        "Add unit tests for mechanistically interpretable inference"
      ]
    }
  ];

  return (
    <section className="contribute-page section container animate-fade-in">
      <Link to="/" className="back-link">&larr; Back to Home</Link>
      <header className="article-header">
        <h1 className="gradient-text">Open Contribution</h1>
        <p className="article-subtitle">
          Join the Frontier. Every breakthrough starts with an open line of code.
        </p>
      </header>

      <div className="repos-detailed-grid">
        {repos.map((repo, i) => (
          <div key={i} className="repo-detail-card glass-container">
            <div className="repo-info-side">
              <h3>{repo.name}</h3>
              <p>{repo.description}</p>
              <a href={repo.link} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                Explore Repo &rarr;
              </a>
            </div>
            <div className="repo-ways-side">
              <h4>Ways to Contribute:</h4>
              <ul>
                {repo.ways.map((way, idx) => (
                  <li key={idx}>{way}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

const SubscriptionForm = () => {
  const [email, setEmail] = React.useState('');
  const [status, setStatus] = React.useState('idle'); // idle, loading, success, error

  const handleSubmit = async (e) => {
    e.preventDefault();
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
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  return (
    <section id="subscribe" className="section subscribe-section">
      <div className="glass-container container subscribe-content animate-fade-in">
        <h2>Subscribe to <span className="gradient-text">Agicademia Papers</span></h2>
        <p>Stay ahead with deep technical dives and curated research summary.</p>

        {status === 'success' ? (
          <div className="success-message" role="status" aria-live="polite">
            <h3>Thank you for subscribing.</h3>
            <p>
              Your subscription has been recorded. As of 3 December 2026, regular
              newsletter delivery is temporarily paused while I resolve an account
              access issue with the email provider used for the mailing automation.
              I no longer have access to the original Gmail account and am waiting
              for Vercel's support team to help restore the account access needed
              to complete the setup.
            </p>
            <p>
              I am working to resume delivery and currently hope to do so by the
              end of this week. This estimate depends on the support resolution,
              and I will update subscribers if the timeline changes.
            </p>
          </div>
        ) : (
          <form className="subscribe-form" onSubmit={handleSubmit}>
            <input
              type="email"
              placeholder="Enter your email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={status === 'loading'}
            />
            <button type="submit" className="btn btn-primary" disabled={status === 'loading'}>
              {status === 'loading' ? 'Joining...' : 'Join the Waitlist'}
            </button>
          </form>
        )}
        {status === 'error' && (
          <p style={{ color: '#ff4d4d', marginTop: '1rem' }}>Something went wrong. Please try again.</p>
        )}
      </div>
    </section>
  );
};

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="app">
        <nav className="navbar container">
          <div className="logo">
            <Link to="/" style={{ textDecoration: 'none', color: 'inherit' }}>AGICADEMIA</Link>
          </div>
          <div className="nav-links">
            <Link to="/contribute">Contribute</Link>
            <a href="/#subscribe">Newsletter</a>
          </div>
        </nav>
        <main>
          <Routes>
            <Route path="/" element={
              <>
                <Hero />
                <Topics />
                <SubscriptionForm />
              </>
            } />
            <Route path="/research/:slug" element={<ArticlePage />} />
            <Route path="/contribute" element={<ContributePage />} />
          </Routes>
        </main>
        <footer className="container">
          <p>&copy; 2026 Agicademia Venture Studio. All rights reserved.</p>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
