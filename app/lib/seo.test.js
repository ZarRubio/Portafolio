import { describe, expect, it, vi } from 'vitest';
import { projectCases } from '@/content/portfolio';
import { homeMeta, legalMeta, notFoundMeta, projectMeta } from './seo';

function findMeta(meta, key, value) {
  return meta.find((item) => item[key] === value);
}

describe('route metadata', () => {
  it('emits canonical, hreflang, social cards and Person JSON-LD', () => {
    vi.stubEnv('VITE_SITE_URL', 'https://portfolio.test');
    const meta = homeMeta('es');

    expect(findMeta(meta, 'rel', 'canonical').href).toBe('https://portfolio.test');
    expect(findMeta(meta, 'hrefLang', 'en').href).toBe('https://portfolio.test/en');
    expect(findMeta(meta, 'name', 'twitter:card').content).toBe('summary_large_image');
    const graph = meta.find((item) => item['script:ld+json'])['script:ld+json']['@graph'];
    const types = graph.map((node) => node['@type']);
    expect(types).toEqual(expect.arrayContaining(['WebSite', 'ProfilePage', 'Person', 'ProfessionalService']));
    const person = graph.find((node) => node['@type'] === 'Person');
    expect(person.sameAs).toContain('https://github.com/ZarRubio');
    expect(person.email).toBe('mailto:arubiocalixto@gmail.com');
    expect(graph.find((node) => node['@type'] === 'ProfessionalService').contactPoint.telephone).toBe('+51988444953');
    expect(meta.find((item) => item.type === 'text/markdown').href).toBe('https://portfolio.test/index.md');
  });

  it('describes the legal page with its alternates and markdown twin', () => {
    vi.stubEnv('VITE_SITE_URL', 'https://portfolio.test');
    const meta = legalMeta('en');
    expect(findMeta(meta, 'rel', 'canonical').href).toBe('https://portfolio.test/en/legal');
    expect(findMeta(meta, 'hrefLang', 'es').href).toBe('https://portfolio.test/legal');
    expect(meta.find((item) => item.type === 'text/markdown').href).toBe('https://portfolio.test/en/legal/index.md');
  });

  it('uses the real bilingual project path in CreativeWork metadata', () => {
    vi.stubEnv('VITE_SITE_URL', 'https://portfolio.test');
    const meta = projectMeta(projectCases[1], 'en');
    expect(findMeta(meta, 'rel', 'canonical').href).toBe('https://portfolio.test/en/projects/mobile-quoting-app');
    const graph = meta.find((item) => item['script:ld+json'])['script:ld+json']['@graph'];
    expect(graph.map((node) => node['@type'])).toEqual(expect.arrayContaining(['CreativeWork', 'BreadcrumbList']));
  });

  it('marks 404 pages as noindex', () => {
    expect(findMeta(notFoundMeta('es'), 'name', 'robots').content).toBe('noindex, nofollow');
  });
});
