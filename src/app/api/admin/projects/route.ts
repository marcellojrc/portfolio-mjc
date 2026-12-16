import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSession, requireRoles } from '@/lib/auth';
import { projectSchema } from '@/schemas';
import { revalidatePortfolioPaths } from '@/lib/revalidate';

export async function POST(request: Request) {
  const session = await getSession();
  const authError = requireRoles(session, ['ADMIN', 'EDITOR']);
  if (authError) return authError;

  try {
    const body = await request.json();
    const parseResult = projectSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Dados inválidos.', details: parseResult.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { media, ...projectData } = parseResult.data;

    const count = await prisma.project.count();

    const newProject = await prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          ...projectData,
          order: count + 1,
        },
      });

      if (media && media.length > 0) {
        await tx.projectMedia.createMany({
          data: media.map((m, idx) => ({
            projectId: project.id,
            url: m.url,
            type: m.type,
            alt: m.alt || project.title,
            caption: m.caption,
            order: m.order || idx + 1,
          })),
        });
      }

      return project;
    });

    await prisma.activityLog.create({
      data: {
        userId: session!.userId,
        action: 'PROJECT_CREATED',
        details: `Projeto criado: "${newProject.title}" (#${newProject.number}).`,
      },
    });

    revalidatePortfolioPaths([`/projects/${newProject.slug}`]);

    return NextResponse.json({ success: true, project: newProject }, { status: 201 });
  } catch (error) {
    console.error('Erro ao criar projeto:', error);
    return NextResponse.json({ error: 'Erro ao criar projeto.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  const authError = requireRoles(session, ['ADMIN', 'EDITOR']);
  if (authError) return authError;

  try {
    const body = (await request.json()) as { orderedIds?: string[] };
    if (!Array.isArray(body.orderedIds) || body.orderedIds.length === 0) {
      return NextResponse.json({ error: 'Lista orderedIds inválida.' }, { status: 400 });
    }

    await prisma.$transaction(
      body.orderedIds.map((id, index) =>
        prisma.project.update({
          where: { id },
          data: { order: index + 1 },
        })
      )
    );

    revalidatePortfolioPaths();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erro ao reordenar projetos:', error);
    return NextResponse.json({ error: 'Erro ao reordenar projetos.' }, { status: 500 });
  }
}
