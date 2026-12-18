// WebMCP: exposes read-only portfolio tools to in-browser agents
// (navigator.modelContext.registerTool). Loaded lazily from root.jsx only when
// the browser supports it, so it never weighs on the critical bundle.
import {
  experienceItems,
  getHomePath,
  getLegalPath,
  getMarkdownPath,
  getProjectBySlug,
  getProjectPath,
  profile,
  projectCases,
  skillGroups,
} from '@/content/portfolio';

const localeSchema = {
  type: 'string',
  enum: ['es', 'en'],
  description: 'Response language: "es" (Spanish, default) or "en" (English).',
};

const pickLocale = (value) => (value === 'en' ? 'en' : value === 'es' ? 'es' : document.documentElement.lang === 'en' ? 'en' : 'es');
const absolute = (pathname) => new URL(pathname, window.location.origin).href;
const result = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] });

function contactInfo(locale) {
  return {
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    linkedin: profile.social.linkedin,
    github: profile.social.github,
    location: profile.location[locale],
    contactSection: absolute(`${getHomePath(locale)}#contact`),
    privacy: absolute(getLegalPath(locale)),
  };
}

export const tools = [
  {
    name: 'get_profile',
    description: 'Get Adrián Rubio’s professional profile: role, location, availability, experience, skills and contact details.',
    inputSchema: { type: 'object', properties: { locale: localeSchema } },
    annotations: { readOnlyHint: true },
    execute: async ({ locale } = {}) => {
      const lang = pickLocale(locale);
      return result({
        name: profile.name,
        role: lang === 'es' ? 'Desarrollador Full Stack & IA' : 'Full Stack & AI Developer',
        experience: experienceItems.map((item) => ({
          period: item.period,
          title: item.content[lang].title,
          organization: item.content[lang].context,
          summary: item.content[lang].summary,
        })),
        skills: skillGroups.map((group) => ({ area: group.content[lang], skills: group.skills })),
        contact: contactInfo(lang),
        markdown: absolute(getMarkdownPath(getHomePath(lang))),
      });
    },
  },
  {
    name: 'list_projects',
    description: 'List the case studies in the portfolio with their slug, year, stack, summary and URL.',
    inputSchema: { type: 'object', properties: { locale: localeSchema } },
    annotations: { readOnlyHint: true },
    execute: async ({ locale } = {}) => {
      const lang = pickLocale(locale);
      return result(
        projectCases.map((project) => ({
          slug: project.slugs[lang],
          title: project.content[lang].title,
          year: project.year,
          stack: project.stack,
          summary: project.content[lang].summary,
          url: absolute(getProjectPath(project, lang)),
        })),
      );
    },
  },
  {
    name: 'get_project',
    description: 'Get one case study in full: problem, constraints, decisions, outcomes and stack. Use a slug from list_projects.',
    inputSchema: {
      type: 'object',
      properties: { slug: { type: 'string', description: 'Project slug, as returned by list_projects.' }, locale: localeSchema },
      required: ['slug'],
    },
    annotations: { readOnlyHint: true },
    execute: async ({ slug, locale } = {}) => {
      const lang = pickLocale(locale);
      const project = getProjectBySlug(lang, slug) || projectCases.find((item) => Object.values(item.slugs).includes(slug));
      if (!project) return { ...result({ error: `Unknown project slug: ${slug}` }), isError: true };
      const c = project.content[lang];
      return result({
        title: c.title,
        year: project.year,
        role: c.role,
        status: c.status,
        summary: c.summary,
        problem: c.problem,
        constraints: c.constraints,
        decisions: (c.decisions || []).map(([title, detail]) => ({ title, detail })),
        outcomes: c.outcomes,
        metrics: (project.metrics || []).map((metric) => `${metric.value} ${metric.label[lang]}`),
        stack: project.stack,
        links: project.links,
        url: absolute(getProjectPath(project, lang)),
      });
    },
  },
  {
    name: 'get_contact_info',
    description: 'Get Adrián Rubio’s contact details (email, phone, LinkedIn, GitHub). To send a message, use the contact form tool on the home page or email directly.',
    inputSchema: { type: 'object', properties: { locale: localeSchema } },
    annotations: { readOnlyHint: true },
    execute: async ({ locale } = {}) => result(contactInfo(pickLocale(locale))),
  },
];

let registered = false;

export function registerWebMcpTools(modelContext = globalThis.navigator?.modelContext) {
  if (registered || typeof modelContext?.registerTool !== 'function') return false;
  for (const tool of tools) {
    try {
      modelContext.registerTool(tool);
    } catch {
      // A tool with the same name may already exist (e.g. after a hot reload).
    }
  }
  registered = true;
  return true;
}
