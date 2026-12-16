import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as experienceRoute from '@/app/api/admin/experience/route';
import * as educationRoute from '@/app/api/admin/education/route';
import * as skillsRoute from '@/app/api/admin/skills/route';
import * as auth from '@/lib/auth';
import { prisma } from '@/lib/db';

vi.mock('@/lib/auth', () => ({
  getSession: vi.fn(),
  requireRoles: vi.fn(),
}));

vi.mock('@/lib/db', () => ({
  prisma: {
    $transaction: vi.fn(async (ops: unknown[]) => ops),
    experience: {
      update: vi.fn(({ where, data }) => ({ id: where.id, order: data.order })),
    },
    education: {
      update: vi.fn(({ where, data }) => ({ id: where.id, order: data.order })),
    },
    skill: {
      update: vi.fn(({ where, data }) => ({ id: where.id, order: data.order })),
    },
  },
}));

describe('Reordenação Atómica em Lote (PATCH /api/admin/*)', () => {
  const adminSession = {
    userId: 'usr_admin',
    email: 'admin@example.com',
    name: 'Marcelo',
    role: 'ADMIN' as const,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth.getSession).mockResolvedValue(adminSession);
    vi.mocked(auth.requireRoles).mockReturnValue(null);
  });

  it('PATCH /api/admin/experience reordena experiências numa única transação', async () => {
    const patchFn = (experienceRoute as any).PATCH;
    expect(typeof patchFn).toBe('function');

    const req = new Request('http://localhost:3000/api/admin/experience', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds: ['exp_3', 'exp_1', 'exp_2'] }),
    });

    const res = await patchFn(req);
    expect(res.status).toBe(200);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.experience.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'exp_3' },
      data: { order: 1 },
    });
    expect(prisma.experience.update).toHaveBeenNthCalledWith(3, {
      where: { id: 'exp_2' },
      data: { order: 3 },
    });
  });

  it('PATCH /api/admin/education reordena formações numa única transação', async () => {
    const patchFn = (educationRoute as any).PATCH;
    expect(typeof patchFn).toBe('function');

    const req = new Request('http://localhost:3000/api/admin/education', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds: ['edu_2', 'edu_1'] }),
    });

    const res = await patchFn(req);
    expect(res.status).toBe(200);
    expect(prisma.education.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'edu_2' },
      data: { order: 1 },
    });
  });

  it('PATCH /api/admin/skills reordena competências numa única transação', async () => {
    const patchFn = (skillsRoute as any).PATCH;
    expect(typeof patchFn).toBe('function');

    const req = new Request('http://localhost:3000/api/admin/skills', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds: ['sk_2', 'sk_1'] }),
    });

    const res = await patchFn(req);
    expect(res.status).toBe(200);
    expect(prisma.skill.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'sk_2' },
      data: { order: 1 },
    });
  });
});
