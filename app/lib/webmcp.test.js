import { describe, expect, it, vi } from 'vitest';
import { projectCases } from '@/content/portfolio';
import { registerWebMcpTools, tools } from './webmcp';

const parse = (response) => JSON.parse(response.content[0].text);

describe('WebMCP tools', () => {
  it('registers every tool with a name, description, schema and execute callback', () => {
    const registerTool = vi.fn();
    expect(registerWebMcpTools({ registerTool })).toBe(true);
    expect(registerTool).toHaveBeenCalledTimes(tools.length);
    for (const [tool] of registerTool.mock.calls) {
      expect(tool.name).toMatch(/^[a-z_]+$/);
      expect(tool.description.length).toBeGreaterThan(20);
      expect(tool.inputSchema.type).toBe('object');
      expect(typeof tool.execute).toBe('function');
    }
  });

  it('lists projects and returns one by slug', async () => {
    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));
    const list = parse(await byName.list_projects.execute({ locale: 'en' }));
    expect(list).toHaveLength(projectCases.length);
    const project = parse(await byName.get_project.execute({ slug: list[0].slug, locale: 'en' }));
    expect(project.title).toBe(projectCases[0].content.en.title);
    const missing = await byName.get_project.execute({ slug: 'nope' });
    expect(missing.isError).toBe(true);
  });

  it('exposes machine-readable contact details', async () => {
    const tool = tools.find((item) => item.name === 'get_contact_info');
    expect(parse(await tool.execute({ locale: 'es' })).email).toBe('arubiocalixto@gmail.com');
  });
});
