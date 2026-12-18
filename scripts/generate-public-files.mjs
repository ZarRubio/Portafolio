import fs from 'node:fs/promises';
import path from 'node:path';
import {
  credentials,
  dictionary,
  experienceItems,
  getHomePath,
  getLegalPath,
  getMarkdownPath,
  getProjectPath,
  profile,
  projectCases,
  skillGroups,
} from '../app/content/portfolio.js';

const siteUrl = process.env.VITE_SITE_URL.replace(/\/$/, '');
const outputDirectory = path.resolve('build/client');
const absolute = (pathname) => `${siteUrl}${pathname === '/' ? '' : pathname}`;
const lastModified = new Date().toISOString().slice(0, 10);

const routes = [
  { path: getHomePath('es'), priority: '1.0', changefreq: 'monthly' },
  { path: getHomePath('en'), priority: '0.9', changefreq: 'monthly' },
  ...projectCases.flatMap((project) => [
    { path: getProjectPath(project, 'es'), priority: '0.8', changefreq: 'monthly' },
    { path: getProjectPath(project, 'en'), priority: '0.8', changefreq: 'monthly' },
  ]),
  { path: getLegalPath('es'), priority: '0.3', changefreq: 'yearly' },
  { path: getLegalPath('en'), priority: '0.3', changefreq: 'yearly' },
];

// --- sitemap.xml -----------------------------------------------------------
const xmlRoutes = routes
  .map(
    ({ path: routePath, priority, changefreq }) => `  <url>\n    <loc>${absolute(routePath)}</loc>\n    <lastmod>${lastModified}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`,
  )
  .join('\n');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlRoutes}\n</urlset>\n`;

// --- robots.txt (with Content Signals, https://contentsignals.org) ---------
const robots = `# Content Signals: search and AI answers allowed with attribution; no AI training.
User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=no
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`;

// --- Markdown twins of every page ------------------------------------------
const list = (items) => items.map((item) => `- ${item}`).join('\n');

function contactMarkdown(locale) {
  const label = locale === 'es' ? { title: 'Contacto', phone: 'Teléfono', location: 'Ubicación' } : { title: 'Contact', phone: 'Phone', location: 'Location' };
  return `## ${label.title}\n\n${list([
    `Email: [${profile.email}](mailto:${profile.email})`,
    `${label.phone}: [${profile.phone}](${profile.phoneHref})`,
    `LinkedIn: ${profile.social.linkedin}`,
    `GitHub: ${profile.social.github}`,
    `${label.location}: ${profile.location[locale]}`,
  ])}`;
}

function footerMarkdown(locale) {
  const copy = dictionary[locale].footer;
  const other = locale === 'es' ? '[English version](' + absolute(getMarkdownPath('/en')) + ')' : '[Versión en español](' + absolute(getMarkdownPath('/')) + ')';
  return `---\n\n${copy.legal}: ${absolute(getLegalPath(locale))} · ${other}`;
}

function homeMarkdown(locale) {
  const copy = dictionary[locale];
  const t = copy.home;
  const jobs = experienceItems.filter((item) => !item.education);
  const education = experienceItems.filter((item) => item.education);
  const h = locale === 'es'
    ? { about: 'Sobre mí', experience: 'Experiencia', projects: 'Proyectos', skills: 'Habilidades', education: 'Formación', credentials: 'Credenciales' }
    : { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', credentials: 'Credentials' };

  return [
    `# ${profile.name} — ${copy.hero.eyebrow}`,
    `> ${copy.hero.intro}`,
    `${profile.location[locale]}.`,
    `## ${h.about}\n\n${copy.profile.paragraphs.join('\n\n')}`,
    `## ${h.experience}\n\n${jobs
      .map((job) => {
        const c = job.content[locale];
        return `### ${c.title} · ${c.context} (${job.period})\n\n${c.summary}\n\n${list(c.highlights || [])}`;
      })
      .join('\n\n')}`,
    `## ${h.projects}\n\n${projectCases
      .map((project) => {
        const c = project.content[locale];
        return `- [${c.title}](${absolute(getProjectPath(project, locale))}) (${project.year}): ${c.summary}`;
      })
      .join('\n')}`,
    `## ${h.skills}\n\n${skillGroups.map((group) => `- **${group.content[locale]}:** ${group.skills.join(', ')}`).join('\n')}`,
    `## ${h.education}\n\n${education
      .map((item) => {
        const c = item.content[locale];
        return `- ${c.title} · ${c.context} (${item.period})`;
      })
      .join('\n')}`,
    credentials.length
      ? `## ${h.credentials}\n\n${credentials
          .map((item) => `- ${item.name[locale]} · ${item.issuer} (${item.year})${item.certificateUrl ? `: ${item.certificateUrl}` : ''}`)
          .join('\n')}`
      : '',
    contactMarkdown(locale),
    footerMarkdown(locale),
  ]
    .filter(Boolean)
    .join('\n\n');
}

function projectMarkdown(project, locale) {
  const c = project.content[locale];
  const labels = dictionary[locale].project;
  const links = [
    project.links.demoUrl && `${labels.demo}: ${project.links.demoUrl}`,
    project.links.repositoryUrl && `${labels.repository}: ${project.links.repositoryUrl}`,
  ].filter(Boolean);

  return [
    `# ${c.title}`,
    `> ${c.summary}`,
    list([`${c.eyebrow}`, `${project.year}`, c.role, c.status].filter(Boolean)),
    `## ${labels.problem}\n\n${c.problem}`,
    `## ${labels.constraints}\n\n${list(c.constraints || [])}`,
    `## ${labels.decisions}\n\n${(c.decisions || []).map(([title, text]) => `- **${title}:** ${text}`).join('\n')}`,
    `## ${labels.outcomes}\n\n${list(c.outcomes || [])}`,
    project.metrics?.length ? list(project.metrics.map((metric) => `**${metric.value}** ${metric.label[locale]}`)) : '',
    `## ${labels.stack}\n\n${project.stack.join(', ')}`,
    links.length ? list(links) : '',
    `${labels.back}: ${absolute(`${getHomePath(locale)}#work`)}`,
    contactMarkdown(locale),
    footerMarkdown(locale),
  ]
    .filter(Boolean)
    .join('\n\n');
}

function legalMarkdown(locale) {
  const copy = dictionary[locale].legal;
  return [
    `# ${copy.title}`,
    copy.intro,
    ...copy.sections.map(([heading, paragraphs]) => `## ${heading}\n\n${paragraphs.join('\n\n')}`),
    `_${copy.updated}_`,
  ].join('\n\n');
}

const markdownPages = [
  { path: getHomePath('es'), body: homeMarkdown('es') },
  { path: getHomePath('en'), body: homeMarkdown('en') },
  ...projectCases.flatMap((project) => [
    { path: getProjectPath(project, 'es'), body: projectMarkdown(project, 'es') },
    { path: getProjectPath(project, 'en'), body: projectMarkdown(project, 'en') },
  ]),
  { path: getLegalPath('es'), body: legalMarkdown('es') },
  { path: getLegalPath('en'), body: legalMarkdown('en') },
];

// --- llms.txt (https://llmstxt.org) ----------------------------------------
const projectLines = projectCases
  .flatMap((project) => [
    `- [${project.content.es.title} (ES)](${absolute(getMarkdownPath(getProjectPath(project, 'es')))}): ${project.content.es.summary}`,
    `- [${project.content.en.title} (EN)](${absolute(getMarkdownPath(getProjectPath(project, 'en')))}): ${project.content.en.summary}`,
  ])
  .join('\n');
const llms = `# ${profile.name}

> Full Stack & AI Developer in Lima, Peru: generative AI agents (LangGraph, function calling), RAG, and full stack business applications (Next.js, Node.js, Python, SQL). Open to hybrid or remote roles and projects.

Every page is also available as Markdown: request it with \`Accept: text/markdown\` or append \`/index.md\` to the path (\`/index.md\` for the home page).

## Main pages
- [Portafolio en español](${absolute(getMarkdownPath('/'))}): perfil, experiencia, proyectos, habilidades y contacto.
- [Portfolio in English](${absolute(getMarkdownPath('/en'))}): profile, experience, projects, skills, and contact.

## Case studies
${projectLines}

## Contact
- Email: [${profile.email}](mailto:${profile.email})
- Phone: [${profile.phone}](${profile.phoneHref})
- LinkedIn: ${profile.social.linkedin}
- GitHub: ${profile.social.github}

## Optional
- [Privacidad y términos](${absolute(getLegalPath('es'))})
- [Privacy and terms](${absolute(getLegalPath('en'))})
- [Sitemap](${siteUrl}/sitemap.xml)
`;

await fs.mkdir(outputDirectory, { recursive: true });
await Promise.all([
  fs.writeFile(path.join(outputDirectory, 'robots.txt'), robots, 'utf8'),
  fs.writeFile(path.join(outputDirectory, 'sitemap.xml'), sitemap, 'utf8'),
  fs.writeFile(path.join(outputDirectory, 'llms.txt'), llms, 'utf8'),
  ...markdownPages.map(async ({ path: routePath, body }) => {
    const file = path.join(outputDirectory, getMarkdownPath(routePath));
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, `${body.trim()}\n\nURL: ${absolute(routePath)}\n`, 'utf8');
  }),
]);

console.log(`Generated robots.txt, sitemap.xml, llms.txt and ${markdownPages.length} Markdown pages in build/client.`);
