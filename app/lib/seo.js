import { getDictionary, getHomePath, getLegalPath, getMarkdownPath, getProjectPath, profile } from '@/content/portfolio';

const descriptions = {
  es: 'Portafolio de Adrián Rubio, desarrollador Full Stack & IA en Lima: agentes con LangGraph, RAG, Next.js, Node.js, Python y SQL en aplicaciones de negocio en uso.',
  en: 'Portfolio of Adrián Rubio, a Full Stack & AI Developer in Lima: LangGraph agents, RAG, Next.js, Node.js, Python, and SQL in business applications in real use.',
};

export function getSiteUrl() {
  const configured = import.meta.env.VITE_SITE_URL || 'http://localhost:3000';
  return configured.replace(/\/$/, '');
}

function absolute(pathname) {
  return `${getSiteUrl()}${pathname === '/' ? '' : pathname}`;
}

function sharedMeta({ locale, title, description, pathname, alternatePath, imagePath = '/adrian-rubio.jpg', structuredData }) {
  const canonical = absolute(pathname);
  const alternateLocale = locale === 'es' ? 'en' : 'es';
  const image = absolute(imagePath);

  return [
    { title },
    { name: 'description', content: description },
    { name: 'author', content: profile.name },
    { property: 'og:locale', content: locale === 'es' ? 'es_PE' : 'en_US' },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: profile.name },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: canonical },
    { property: 'og:image', content: image },
    { property: 'og:image:alt', content: profile.portraitAlt[locale] },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: image },
    { tagName: 'link', rel: 'canonical', href: canonical },
    { tagName: 'link', rel: 'alternate', hrefLang: locale, href: canonical },
    { tagName: 'link', rel: 'alternate', hrefLang: alternateLocale, href: absolute(alternatePath) },
    { tagName: 'link', rel: 'alternate', hrefLang: 'x-default', href: absolute('/') },
    { tagName: 'link', rel: 'alternate', type: 'text/markdown', href: absolute(getMarkdownPath(pathname)) },
    { 'script:ld+json': structuredData },
  ];
}

const ids = {
  website: () => `${getSiteUrl()}/#website`,
  person: () => `${getSiteUrl()}/#person`,
  business: () => `${getSiteUrl()}/#business`,
};

const sameAs = () => [profile.social.github, profile.social.linkedin];

function personNode(locale) {
  return {
    '@type': 'Person',
    '@id': ids.person(),
    name: profile.name,
    alternateName: profile.shortName,
    url: absolute('/'),
    image: absolute('/adrian-rubio.jpg'),
    jobTitle: locale === 'es' ? 'Desarrollador Full Stack & IA' : 'Full Stack & AI Developer',
    email: `mailto:${profile.email}`,
    telephone: profile.phone.replace(/\s+/g, ''),
    address: { '@type': 'PostalAddress', addressLocality: 'Lima', addressCountry: 'PE' },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Universidad Peruana de Ciencias Aplicadas (UPC)' },
    sameAs: sameAs(),
    knowsAbout: ['Generative AI', 'LangGraph', 'RAG', 'Next.js', 'Node.js', 'Python', 'SQL', 'Java'],
  };
}

function businessNode(locale) {
  return {
    '@type': 'ProfessionalService',
    '@id': ids.business(),
    name: locale === 'es' ? `${profile.shortName} · Desarrollo Full Stack & IA` : `${profile.shortName} · Full Stack & AI Development`,
    description: descriptions[locale],
    url: absolute(getHomePath(locale)),
    image: absolute('/adrian-rubio.jpg'),
    email: profile.email,
    telephone: profile.phone.replace(/\s+/g, ''),
    address: { '@type': 'PostalAddress', addressLocality: 'Lima', addressCountry: 'PE' },
    areaServed: locale === 'es' ? 'Perú y remoto' : 'Peru and remote',
    founder: { '@id': ids.person() },
    sameAs: sameAs(),
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: locale === 'es' ? 'consultas' : 'inquiries',
      email: profile.email,
      telephone: profile.phone.replace(/\s+/g, ''),
      availableLanguage: ['es', 'en'],
      url: absolute(`${getHomePath(locale)}#contact`),
    },
  };
}

function websiteNode() {
  return {
    '@type': 'WebSite',
    '@id': ids.website(),
    url: absolute('/'),
    name: profile.name,
    inLanguage: ['es', 'en'],
    author: { '@id': ids.person() },
    publisher: { '@id': ids.person() },
  };
}

function breadcrumb(locale, items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: profile.shortName, path: getHomePath(locale) }, ...items].map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  };
}

export function homeMeta(locale) {
  const pathname = getHomePath(locale);
  const alternatePath = getHomePath(locale === 'es' ? 'en' : 'es');
  const title =
    locale === 'es'
      ? 'Adrián Rubio | Desarrollador Full Stack & IA'
      : 'Adrián Rubio | Full Stack & AI Developer';

  return sharedMeta({
    locale,
    title,
    description: descriptions[locale],
    pathname,
    alternatePath,
    structuredData: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'ProfilePage',
          '@id': `${absolute(pathname)}#webpage`,
          url: absolute(pathname),
          name: title,
          description: descriptions[locale],
          inLanguage: locale,
          isPartOf: { '@id': ids.website() },
          mainEntity: { '@id': ids.person() },
        },
        websiteNode(),
        personNode(locale),
        businessNode(locale),
      ],
    },
  });
}

export function projectMeta(project, locale) {
  if (!project) return [];
  const content = project.content[locale];
  const pathname = getProjectPath(project, locale);
  const alternatePath = getProjectPath(project, locale === 'es' ? 'en' : 'es');

  return sharedMeta({
    locale,
    title: `${content.title} | ${profile.shortName}`,
    description: content.summary,
    pathname,
    alternatePath,
    structuredData: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CreativeWork',
          '@id': `${absolute(pathname)}#work`,
          name: content.title,
          description: content.summary,
          creator: { '@id': ids.person() },
          dateCreated: project.year,
          keywords: project.stack.join(', '),
          inLanguage: locale,
          url: absolute(pathname),
          isPartOf: { '@id': ids.website() },
        },
        breadcrumb(locale, [
          { name: locale === 'es' ? 'Proyectos' : 'Projects', path: `${getHomePath(locale)}#work` },
          { name: content.title, path: pathname },
        ]),
        { '@type': 'Person', '@id': ids.person(), name: profile.name, url: absolute('/'), sameAs: sameAs() },
      ],
    },
  });
}

export function legalMeta(locale) {
  const copy = getDictionary(locale).legal;
  const pathname = getLegalPath(locale);

  return sharedMeta({
    locale,
    title: `${copy.title} | ${profile.shortName}`,
    description: copy.intro,
    pathname,
    alternatePath: getLegalPath(locale === 'es' ? 'en' : 'es'),
    structuredData: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${absolute(pathname)}#webpage`,
          url: absolute(pathname),
          name: copy.title,
          description: copy.intro,
          inLanguage: locale,
          isPartOf: { '@id': ids.website() },
          about: { '@id': ids.person() },
        },
        breadcrumb(locale, [{ name: copy.title, path: pathname }]),
      ],
    },
  });
}

export function notFoundMeta(locale) {
  return [
    { title: locale === 'es' ? `Página no encontrada | ${profile.shortName}` : `Page not found | ${profile.shortName}` },
    { name: 'robots', content: 'noindex, nofollow' },
  ];
}
