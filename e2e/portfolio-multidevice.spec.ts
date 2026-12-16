import { test, expect, type Page } from '@playwright/test';

async function assertNoHorizontalOverflow(page: Page, routeLabel: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Overflow horizontal detetado em ${routeLabel} (scrollWidth=${metrics.scrollWidth}, innerWidth=${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

test.describe('Portfólio-CV Multi-Ecrã (Telemóvel, Tablet, PC e TV/4K)', () => {
  test('Início apresenta identidade pessoal, resumo vivo de CV, retrato e zero overflow horizontal', async ({
    page,
  }, testInfo) => {
    await page.goto('/');

    // 1. Identidade pessoal logo à entrada (Extensão do CV)
    await expect(page.getByText(/Portfólio & Curriculum Vitae Vivo/i)).toBeVisible();
    await expect(page.locator('h1')).toContainText(/MARCELO/i);

    // 2. Link direto para o CV PDF visível no Hero
    const cvButton = page.getByRole('link', { name: /Baixar CV Completo/i });
    await expect(cvButton).toBeVisible();
    await expect(cvButton).toHaveAttribute('href', /http|\/|\.pdf/i);

    // 3. Síntese Curricular (Formação + Experiência + Arsenal Técnico)
    await expect(page.getByText(/QUEM SOU & PERCURSO TÉCNICO/i)).toBeVisible();
    await expect(page.getByText(/Formação Académica/i).first()).toBeVisible();
    await expect(page.getByText(/Experiência & Docência/i).first()).toBeVisible();
    await expect(page.getByText(/Arsenal Técnico/i).first()).toBeVisible();

    // 4. Obras em Destaque e Registos em Campo
    await expect(page.getByText(/OBRAS & PROJETOS EM DESTAQUE/i)).toBeVisible();
    await expect(page.getByText(/PRÁTICA EM CAMPO, DOCÊNCIA BIM/i)).toBeVisible();

    // 5. Verificar zero overflow horizontal neste formato de ecrã
    await assertNoHorizontalOverflow(page, `/ (${testInfo.project.name})`);
  });

  test('Navegação fluida, filtros de projetos, Lightbox e responsividade em todas as páginas', async ({
    page,
    viewport,
  }, testInfo) => {
    await page.goto('/');
    const width = viewport?.width ?? 1440;

    // Navegar para Projetos (usando menu móvel em Telemóvel/Tablet < 1024px ou nav superior em PC/TV)
    if (width < 1024) {
      const menuBtn = page.getByRole('button', { name: /Abrir Menu/i });
      await expect(menuBtn).toBeVisible();
      await menuBtn.click();
      const dialog = page.getByRole('dialog', { name: /Menu de navegação móvel/i });
      await expect(dialog).toBeVisible();
      await dialog.getByRole('link', { name: 'Projetos' }).click();
    } else {
      await page
        .getByRole('navigation', { name: /Navegação principal/i })
        .getByRole('link', { name: 'Projetos' })
        .click();
    }

    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.locator('h1')).toContainText(/PROJETOS ARQUITETÓNICOS/i);
    await assertNoHorizontalOverflow(page, `/projects (${testInfo.project.name})`);

    // Testar filtro interativo de categorias
    const tabs = page.getByRole('tab');
    const tabCount = await tabs.count();
    if (tabCount > 1) {
      await tabs.nth(1).click();
      await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
      await tabs.first().click();
    }

    // Abrir primeiro Case Study se existir
    const firstCaseStudyLink = page.getByRole('link', { name: /Ver Case Study/i }).first();
    if ((await firstCaseStudyLink.count()) > 0) {
      await firstCaseStudyLink.click();
      await expect(page).toHaveURL(/\/projects\/.+/);
      await assertNoHorizontalOverflow(page, `/projects/[slug] (${testInfo.project.name})`);
    }

    // Verificar páginas Sobre, Experiência e Contacto sem quebras de layout
    for (const route of ['/about', '/experience', '/contact']) {
      await page.goto(route);
      await expect(page.locator('h1')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${route} (${testInfo.project.name})`);
    }
  });
});
