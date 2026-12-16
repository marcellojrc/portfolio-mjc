import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSession, requireRoles } from '@/lib/auth';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, { params }: Props) {
  const session = await getSession();
  const authError = requireRoles(session, ['ADMIN', 'EDITOR', 'VIEWER']);
  if (authError) return authError;

  const { slug } = await params;

  try {
    const project = await prisma.project.findUnique({
      where: { slug },
      select: { id: true, title: true, number: true, slug: true, published: true },
    });

    if (!project) {
      return NextResponse.json({ error: 'Projeto não encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, project });
  } catch {
    return NextResponse.json({ error: 'Erro ao localizar projeto.' }, { status: 500 });
  }
}
