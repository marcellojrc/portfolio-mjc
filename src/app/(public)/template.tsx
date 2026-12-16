import { PageTransition } from '@/components/motion/MotionPrimitives';

export default function PublicTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageTransition>{children}</PageTransition>;
}
