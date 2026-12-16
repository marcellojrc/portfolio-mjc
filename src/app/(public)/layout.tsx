import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { AdminFloatingBar } from '@/components/admin/AdminFloatingBar';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [rawSettings, session] = await Promise.all([
    prisma.siteSettings.findMany({
      where: { key: { in: ['author_cv_url', 'author_name'] } },
    }),
    getSession(),
  ]);

  const settingsMap = Object.fromEntries(rawSettings.map((s) => [s.key, s.value]));
  const canQuickEdit =
    session && (session.role === 'ADMIN' || session.role === 'EDITOR');

  return (
    <div className="flex flex-col min-h-screen bg-[#0c0c0d]">
      <Header
        cvUrl={settingsMap.author_cv_url || undefined}
        authorName={settingsMap.author_name || undefined}
      />
      <main id="main-content" className="flex-grow pt-20">
        {children}
      </main>
      <Footer />
      {canQuickEdit && <AdminFloatingBar userName={session.name} />}
    </div>
  );
}
