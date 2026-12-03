import fetch from 'node-fetch';

const USER_AGENT = 'SafetyPapersCurator/1.0 (+https://agicademia-newsletter.vercel.app/)';

export const waveOneSources = [
  { name: 'METR', method: 'rss', url: 'https://metr.org/feed.xml', homepage: 'https://metr.org/research/', type: 'report', topics: ['evaluations', 'capabilities', 'control'] },
  { name: 'Apollo Research', method: 'sitemap', url: 'https://www.apolloresearch.ai/sitemap.xml', homepage: 'https://www.apolloresearch.ai/research', type: 'research', topics: ['deception', 'scheming', 'evaluations', 'monitoring'] },
  { name: 'Redwood Research', method: 'rss', url: 'https://blog.redwoodresearch.org/feed', homepage: 'https://www.redwoodresearch.org/blog', type: 'article', topics: ['control', 'monitoring', 'threat modeling'] },
  { name: 'FAR.AI', method: 'rss', url: 'https://www.far.ai/blog/rss.xml', homepage: 'https://www.far.ai/blog', type: 'article', topics: ['alignment', 'evaluations', 'interpretability', 'governance'] },
  { name: 'UK AI Security Institute', method: 'atom', url: 'https://www.gov.uk/government/organisations/ai-safety-institute.atom', homepage: 'https://www.aisi.gov.uk/blog', type: 'report', topics: ['evaluations', 'security', 'capabilities', 'governance'] },
  { name: 'GovAI', method: 'sitemap', url: 'https://www.governance.ai/sitemap.xml', homepage: 'https://www.governance.ai/research', type: 'policy', topics: ['governance', 'policy', 'institutional design'] },
  { name: 'Epoch AI', method: 'sitemap', url: 'https://epoch.ai/sitemap.xml', homepage: 'https://epoch.ai/research', type: 'research', topics: ['compute', 'forecasting', 'capabilities', 'measurement'] },
  { name: 'Alignment Research Center', method: 'rss', url: 'https://alignment.org/blog/feed', homepage: 'https://alignment.org/blog', type: 'research', topics: ['alignment', 'evaluations', 'interpretability'] },
];

function decodeXml(value = '') {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}

function tag(block, name) {
  const match = block.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>', 'i'));
  return match ? decodeXml(match[1].replace(/<[^>]+>/g, ' ')) : '';
}

function parseFeed(xml, source) {
  const blocks = [...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)];
  return blocks.slice(0, 8).map(([, kind, block]) => {
    const title = tag(block, 'title');
    const content = tag(block, 'summary') || tag(block, 'description') || tag(block, 'content') || source.topics.join(', ');
    const href = block.match(/<link[^>]*href=["']([^"']+)["']/i);
    const linkText = block.match(/<link([^>]*)>([\s\S]*?)<\/link>/i);
    const url = (href && href[1]) || (linkText && decodeXml(linkText[2])) || tag(block, 'guid') || tag(block, 'id');
    const date = tag(block, 'published') || tag(block, 'updated') || tag(block, 'pubDate') || new Date().toISOString();
    return { title, content, url, date, type: source.type, source_name: source.name, source_url: source.homepage };
  }).filter(item => item.title && item.url && /^https?:\/\//i.test(item.url));
}

async function fetchText(url) {
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html' }, timeout: 20000 });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + url);
  return response.text();
}

async function fetchSitemapSource(source) {
  const firstXml = await fetchText(source.url);
  let sitemapXmls = [firstXml];
  if (/<sitemapindex[\\s>]/i.test(firstXml)) {
    const childSitemaps = [...firstXml.matchAll(/<loc>([\\s\\S]*?)<\\/loc>/gi)]
      .map(match => decodeXml(match[1])).slice(0, 12);
    const childResults = await Promise.allSettled(childSitemaps.map(fetchText));
    sitemapXmls = childResults.filter(result => result.status === 'fulfilled').map(result => result.value);
  }
  const urls = sitemapXmls.flatMap(xml =>
    [...xml.matchAll(/<loc>([\\s\\S]*?)<\\/loc>/gi)].map(match => decodeXml(match[1]))
  );
  const candidates = urls.filter(url => {
    const lower = url.toLowerCase();
    return /^https?:/.test(url) && !/sitemap|tag|category|author|privacy|careers|contact/.test(lower)
      && (source.name === 'Apollo Research' ? /research|blog|publication|evaluation|science/.test(lower)
        : source.name === 'GovAI' ? /research|publication|blog|work/.test(lower)
        : /research|report|forecast|model|compute|blog|publication/.test(lower));
  }).slice(0, 8);

  const results = await Promise.allSettled(candidates.map(async url => {
    const html = await fetchText(url);
    const title = (html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i)?.[1]
      || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/<[^>]+>/g, '').trim();
    const content = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/i)?.[1]
      || html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)/i)?.[1] || source.topics.join(', ');
    const date = html.match(/(?:article:published_time|datePublished)["']?[^>]*content=["']([^"']+)/i)?.[1] || new Date().toISOString();
    return { title, content, url, date, type: source.type, source_name: source.name, source_url: source.homepage };
  }));
  return results.filter(result => result.status === 'fulfilled').map(result => result.value).filter(item => item.title);
}

export async function fetchWaveOneSource(source) {
  if (source.method === 'sitemap') return fetchSitemapSource(source);
  const xml = await fetchText(source.url);
  return parseFeed(xml, source);
}
