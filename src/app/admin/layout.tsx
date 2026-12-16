import { getSession } from '@/lib/auth';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { AdminToaster } from '@/components/admin/AdminToaster';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    return (
      <div className="min-h-screen bg-[#0c0c0d]">
        {children}
        <AdminToaster />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#0c0c0d] text-[#f5f1ea]">
      <AdminSidebar userName={session.name} userEmail={session.email} />
      <main className="flex-grow min-w-0 w-full p-4 sm:p-6 md:p-10 lg:p-12 overflow-y-auto max-w-7xl">
        {children}
      </main>
      <AdminToaster />
    </div>
  );
}
