import { revalidatePath } from 'next/cache';

/**
 * Invalida imediatamente o cache das páginas públicas do portfólio após mutações no CMS.
 * Seguro para execução tanto no runtime do Next.js como em testes unitários Vitest.
 */
export function revalidatePortfolioPaths(extraPaths: string[] = []): void {
  try {
    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/experience');
    revalidatePath('/projects');
    revalidatePath('/contact');

    for (const p of extraPaths) {
      if (p && p.startsWith('/')) {
        revalidatePath(p);
      }
    }
  } catch {
    // Ignorar silenciosamente fora do contexto de request do Next.js (ex.: testes Vitest)
  }
}
