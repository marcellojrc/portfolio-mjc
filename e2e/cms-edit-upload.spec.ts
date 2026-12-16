import { test, expect } from '@playwright/test';
import { SignJWT } from 'jose';
import fs from 'fs';
import path from 'path';

function readEnvValue(key: string): string | undefined {
  if (process.env[key]) return process.env[key];
  const envFiles = ['.env.local', '.env'];
  for (const file of envFiles) {
    const fullPath = path.join(process.cwd(), file);
    if (!fs.existsSync(fullPath)) continue;
    const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const k = trimmed.slice(0, eqIdx).trim();
      if (k === key) {
        let val = trimmed.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        return val;
      }
    }
  }
  return undefined;
}

// PNG 1x1 válido real (assinatura binária canónica 89 50 4E 47 0D 0A 1A 0A)
const VALID_1X1_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test.describe('CMS Fluido — Barra Rápida de Edição & Upload Real de Imagens Sem Bugs', () => {
  const uploadedLocalFiles: string[] = [];

  test.afterAll(() => {
    for (const relUrl of uploadedLocalFiles) {
      if (relUrl.startsWith('/images/uploads/')) {
        const diskPath = path.join(
          process.cwd(),
          'public',
          'images',
          'uploads',
          path.basename(relUrl)
        );
        if (fs.existsSync(diskPath)) {
          fs.unlinkSync(diskPath);
        }
      }
    }
  });

  test('Exibe barra rápida de edição no site público e realiza upload múltiplo e único sem erros', async ({
    page,
    context,
    baseURL,
  }) => {
    const secret = readEnvValue('AUTH_SECRET');
    expect(secret, 'AUTH_SECRET deve existir em .env/.env.local').toBeTruthy();

    const jwtToken = await new SignJWT({
      userId: 'e2e_admin',
      email: 'admin@mjc.test',
      name: 'Marcelo Júnior Cumbe',
      role: 'ADMIN',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(secret!));

    const targetOrigin = new URL(baseURL || 'http://localhost:3100');
    await context.addCookies([
      {
        name: 'mjc_admin_session',
        value: jwtToken,
        domain: targetOrigin.hostname,
        path: '/',
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);

    // 1. Verificar Barra Flutuante de Edição Rápida no site público
    await page.goto('/');
    const floatingBar = page.getByTestId('admin-floating-bar');
    await expect(floatingBar).toBeVisible();
    await expect(floatingBar.getByRole('link', { name: /Editar Perfil & Início/i })).toBeVisible();

    // 2. Aceder diretamente à edição de Perfil & Sobre a partir da barra rápida
    await floatingBar.getByRole('link', { name: /Editar Perfil & Início/i }).click();
    await expect(page).toHaveURL(/\/admin\/about$/);
    await expect(
      page.getByRole('heading', { name: /Perfil, CV & Fotografias Pessoais/i })
    ).toBeVisible();

    // Verificar que as novas secções de fotos pessoais (Atividades 01..03) estão disponíveis para edição
    await expect(
      page.getByText(/03\. Registos Fotográficos em Campo, Docência & Comunidade/i)
    ).toBeVisible();

    // 3. Testar Upload Múltiplo Real de Imagens em Novo Projeto (sem gravar projeto fictício na BD)
    await page.goto('/admin/projects/new');
    await expect(
      page.getByText(/Carregamento Rápido \(1 ou Várias Imagens em Simultâneo\)/i)
    ).toBeVisible();

    const pngBuffer = Buffer.from(VALID_1X1_PNG_BASE64, 'base64');
    const fileInput = page.locator('input[type="file"][multiple]');

    await fileInput.setInputFiles([
      {
        name: 'e2e-planta-teste-01.png',
        mimeType: 'image/png',
        buffer: pngBuffer,
      },
      {
        name: 'e2e-render-teste-02.png',
        mimeType: 'image/png',
        buffer: pngBuffer,
      },
    ]);

    // Aguardar que ambas as imagens apareçam na galeria reordenável do projeto com capa definida
    await expect(page.getByText(/Galeria do Projeto \(2 mídias\)/i)).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/Capa Ativa Definida/i)).toBeVisible();

    // Recolher caminhos locais criados em disco para limpeza automática pós-teste
    const uploadedPaths = await page
      .locator('div.font-mono', { hasText: '/images/uploads/' })
      .allTextContents();
    for (const p of uploadedPaths) {
      const trimmed = p.trim();
      if (trimmed.startsWith('/images/uploads/')) {
        uploadedLocalFiles.push(trimmed);
      }
    }
  });
});
