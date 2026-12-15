import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getTranslations } from 'next-intl/server';
import getVersion from '@/app/(authenticated)/lib/version';
import { getCurrentSession } from '@/app/login/lib/actions';
import PageFooter from '@/components/PageFooter';
import { isLandingPageEnabled } from '@/lib/landing';
import LandingPage from './partials/LandingPage';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('LandingPage');
  return { title: t('metaTitle'), description: t('metaDescription') };
}

export default async function Page() {
  // Runtime env read: the flag must not be frozen into a build-time prerender.
  await connection();
  if (!isLandingPageEnabled()) {
    notFound();
  }

  const { user } = await getCurrentSession();

  return (
    <LandingPage
      isLoggedIn={user !== null}
      version={getVersion()}
      footer={<PageFooter />}
    />
  );
}
