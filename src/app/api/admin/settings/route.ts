import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSession, requireRoles } from '@/lib/auth';
import { safeDeleteAssetFromStorage } from '@/lib/storage';
import { revalidatePortfolioPaths } from '@/lib/revalidate';

const IMAGE_SETTING_KEYS = new Set([
  'about_portrait',
  'hero_bg_image',
  'activity_1_img',
  'activity_2_img',
  'activity_3_img',
]);

export async function GET() {
  const session = await getSession();
  const authError = requireRoles(session, ['ADMIN', 'EDITOR', 'VIEWER']);
  if (authError) return authError;

  try {
    const settings = await prisma.siteSettings.findMany();
    const dictionary: Record<string, string> = {};
    for (const s of settings) {
      dictionary[s.key] = s.value;
    }
    return NextResponse.json({ success: true, settings: dictionary });
  } catch (error) {
    console.error('Erro ao ler definições do site:', error);
    return NextResponse.json({ error: 'Erro ao ler definições do site.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const session = await getSession();
  const authError = requireRoles(session, ['ADMIN', 'EDITOR']);
  if (authError) return authError;

  try {
    const body = await request.json();
    const settings = body.settings as Record<string, string> | undefined;

    if (!settings || typeof settings !== 'object') {
      return NextResponse.json(
        { error: 'Formato inválido. O corpo deve conter o objeto "settings".' },
        { status: 400 }
      );
    }

    const previousImageSettings = await prisma.siteSettings.findMany({
      where: { key: { in: Array.from(IMAGE_SETTING_KEYS) } },
    });

    await prisma.$transaction(async (tx) => {
      for (const [key, value] of Object.entries(settings)) {
        await tx.siteSettings.upsert({
          where: { key },
          update: { value: String(value ?? '') },
          create: { key, value: String(value ?? '') },
        });
      }
    });

    // Limpeza segura de imagens antigas substituídas nas definições do perfil/sobre
    for (const prev of previousImageSettings) {
      const nextVal = settings[prev.key];
      if (nextVal !== undefined && prev.value && prev.value !== nextVal) {
        safeDeleteAssetFromStorage(prev.value).catch((err) => {
          console.warn('Aviso: Limpeza de imagem antiga em SiteSettings:', prev.value, err);
        });
      }
    }

    await prisma.activityLog.create({
      data: {
        userId: session!.userId,
        action: 'SETTINGS_UPDATED',
        details: `Configurações e perfil do site atualizados por ${session!.email}.`,
      },
    });

    revalidatePortfolioPaths();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erro ao atualizar configurações:', error);
    return NextResponse.json({ error: 'Erro ao atualizar configurações.' }, { status: 500 });
  }
}
