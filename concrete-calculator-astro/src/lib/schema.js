// Builds one connected JSON-LD @graph per page. Every entity has a stable @id.
export function buildGraph({ site, origin, tag, url, path, type = 'WebPage', name, description, crumbs = [], nav = [], faq = [], app = null, contactPoint = false }) {
  const org = `${origin}/#organization`;
  const web = `${origin}/#website`;
  const page = `${url}#webpage`;
  const graph = [
    {
      '@type': 'Organization', '@id': org, name: site.name, legalName: site.legalName, url: `${origin}/`,
      description: site.description,
      logo: { '@type': 'ImageObject', '@id': `${origin}/#logo`, url: `${origin}${site.logo}`, contentUrl: `${origin}${site.logo}`, width: 512, height: 512 },
      ...(site.sameAs.length ? { sameAs: site.sameAs } : {}),
      ...(contactPoint ? { contactPoint: { '@type': 'ContactPoint', email: site.contactEmail, contactType: 'customer support' } } : {}),
    },
    { '@type': 'WebSite', '@id': web, name: site.name, url: `${origin}/`, publisher: { '@id': org }, inLanguage: tag },
    ...nav.map((n, i) => ({ '@type': 'SiteNavigationElement', '@id': `${origin}/#nav-${i + 1}`, name: n.name, url: n.url })),
    {
      '@type': type, '@id': page, url, name, description, inLanguage: tag, isPartOf: { '@id': web },
      about: { '@id': org },
      ...(crumbs.length ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
    },
  ];
  if (crumbs.length) {
    graph.push({
      '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
    });
  }
  if (app) {
    graph.push({
      '@type': 'WebApplication', '@id': `${url}#webapp`, name: app.name, url, description: app.description,
      applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: tag,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@id': org }, isPartOf: { '@id': web },
    });
  }
  if (faq.length) {
    graph.push({
      '@type': 'FAQPage', '@id': `${url}#faq`, inLanguage: tag, isPartOf: { '@id': page },
      mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

export const strip = (html) => html.replace(/<[^>]+>/g, '');

// Meta descriptions stay within 160 characters.
export const metaDesc = (text) => {
  const t = strip(text).replace(/\s+/g, ' ').trim();
  if (t.length <= 160) return t;
  const cut = t.slice(0, 157);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '…';
};
