import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [320, 768, 1440]) {
  test(`home remains navigable and stable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Soy Adrián');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    if (width < 820) {
      await page.getByRole('button', { name: 'Abrir menú' }).click();
      await expect(page.getByRole('dialog', { name: 'Navegación principal' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    } else {
      await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toBeVisible();
    }
  });
}

test('deep links, reloads and locale equivalents use prerendered routes', async ({ page }) => {
  await page.goto('/proyectos/cotizador-movil');
  await expect(page.getByRole('heading', { level: 1, name: 'Cotizador móvil' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Cotizador móvil' })).toBeVisible();

  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/projects\/mobile-quoting-app$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1, name: 'Mobile quoting app' })).toBeVisible();
});

test('unknown routes render an indexable-safe 404 experience', async ({ page }) => {
  await page.goto('/ruta-inexistente');
  await expect(page.getByRole('heading', { level: 1, name: /Esta ruta/ })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
});

test('legacy public routes redirect to their equivalent sections', async ({ page }) => {
  await page.goto('/about');
  await expect(page).toHaveURL(/\/#profile$/);
  await expect(page.getByRole('heading', { name: 'Me interesa que el software sea fácil de continuar.' })).toBeVisible();
});

test('Formspree success and error responses are announced', async ({ page }) => {
  let shouldFail = false;
  await page.route('https://formspree.io/f/**', async (route) => {
    await route.fulfill({ status: shouldFail ? 500 : 200, contentType: 'application/json', body: '{}' });
  });
  await page.goto('/#contact');

  const fillForm = async (suffix) => {
    await page.getByLabel('Nombre').fill(`Ada ${suffix}`);
    await page.getByRole('textbox', { name: 'Email', exact: true }).fill(`ada${suffix}@example.com`);
    await page.getByLabel('Asunto').fill('Proyecto backend');
    await page.getByLabel('Mensaje').fill('Necesito una API documentada para un producto nuevo.');
  };

  await fillForm('ok');
  await page.getByRole('button', { name: 'Enviar mensaje' }).click();
  await expect(page.getByText('Mensaje enviado')).toBeVisible();

  await page.reload();
  shouldFail = true;
  await fillForm('error');
  await page.getByRole('button', { name: 'Enviar mensaje' }).click();
  await expect(page.getByText('No se pudo enviar')).toBeVisible();
});

test('home has no automatically detectable serious accessibility violations', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact))).toEqual([]);
});

test('legal page is linked from the footer and accessible', async ({ page }) => {
  await page.goto('/');
  await page.locator('footer').getByRole('link', { name: 'Privacidad y términos' }).click();
  await expect(page).toHaveURL(/\/legal$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacidad y términos de uso');
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact))).toEqual([]);
});

test('agents get Markdown and discovery Link headers', async ({ request }) => {
  const html = await request.get('/');
  expect(html.headers()['content-type']).toContain('text/html');
  expect(html.headers().link).toContain('</llms.txt>; rel="describedby"');
  expect(html.headers().link).toContain('</index.md>; rel="alternate"; type="text/markdown"');

  const markdown = await request.get('/en/projects/pumpyia', { headers: { Accept: 'text/markdown' } });
  expect(markdown.headers()['content-type']).toContain('text/markdown');
  expect(await markdown.text()).toMatch(/^# PumpyIA/);

  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=no');
  expect(robots).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);
});

test('WebMCP tools are registered on page load when supported', async ({ page }) => {
  await page.addInitScript(() => {
    window.__webmcpTools = [];
    Object.defineProperty(navigator, 'modelContext', {
      value: { registerTool: (tool) => window.__webmcpTools.push(tool) },
    });
  });
  await page.goto('/en');
  await expect.poll(() => page.evaluate(() => window.__webmcpTools.map((tool) => tool.name))).toEqual(
    expect.arrayContaining(['get_profile', 'list_projects', 'get_project', 'get_contact_info']),
  );
  const projects = await page.evaluate(async () => {
    const tool = window.__webmcpTools.find((item) => item.name === 'list_projects');
    return JSON.parse((await tool.execute({})).content[0].text);
  });
  expect(projects[0].url).toContain('/en/projects/');
  await expect(page.locator('form[toolname="send_contact_message"]')).toHaveCount(1);
});
