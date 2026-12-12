'use client';

import LocaleSwitcher from '@/components/LocaleSwitcher';
import NavThemeToggle from '@/components/NavThemeToggle';
import { Button } from '@/components/ui/button';
import { REPOSITORY_URL } from '@/lib/landing';
import { FAST } from '@/lib/motion';
import { MotionConfig, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  GithubIcon,
  HardDrive,
  History,
  KeyRound,
  LayoutGrid,
  Lock,
  PenLine,
  Search,
  Share2,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { ReactNode } from 'react';
import InstallSnippet from './InstallSnippet';
import LandingPreview from './LandingPreview';

const FEATURES: { key: string; icon: LucideIcon }[] = [
  { key: 'boards', icon: LayoutGrid },
  { key: 'editor', icon: PenLine },
  { key: 'collaboration', icon: Users },
  { key: 'history', icon: History },
  { key: 'sharing', icon: Share2 },
  { key: 'encryption', icon: Lock },
  { key: 'mfa', icon: KeyRound },
  { key: 'search', icon: Search },
  { key: 'storage', icon: HardDrive },
];

const SECURITY_POINTS = ['encryption', 'mfa', 'sessions', 'sharing'] as const;

// Technical names, identical in every locale.
const SECURITY_BADGES = [
  { label: 'AES-256-GCM', className: 'bg-accent-pink text-text-accent-pink' },
  { label: 'PBKDF2', className: 'bg-secondary text-foreground' },
  { label: 'TOTP 2FA', className: 'bg-accent-yellow text-text-accent-yellow' },
  { label: 'CSP nonce', className: 'bg-secondary text-foreground' },
  { label: 'Rate limiting', className: 'alert-danger' },
  { label: 'Apache-2.0', className: 'bg-secondary text-foreground' },
];

type LandingPageProps = {
  isLoggedIn: boolean;
  registrationAllowed: boolean;
  version: string;
  footer?: ReactNode;
};

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-64px' }}
      transition={FAST}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function SectionHeading({
  label,
  title,
  description,
  centered = false,
}: {
  label: string;
  title: string;
  description?: string;
  centered?: boolean;
}) {
  return (
    <div className={centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <h2 className="mt-3 text-[24px] md:text-[32px] font-bold tracking-tight text-foreground">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base text-muted-foreground">{description}</p>
      )}
    </div>
  );
}

export default function LandingPage({
  isLoggedIn,
  registrationAllowed,
  version,
  footer,
}: LandingPageProps) {
  const t = useTranslations('LandingPage');

  const primaryCta = isLoggedIn
    ? { href: '/', label: t('nav.openApp') }
    : registrationAllowed
      ? { href: '/register', label: t('nav.getStarted') }
      : { href: '/login', label: t('nav.signIn') };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-background text-foreground">
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
          <nav
            aria-label={t('nav.label')}
            className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-6 lg:px-8"
          >
            <Link href="/landing" aria-label="daylog">
              <Image
                src="/daylog.svg"
                width="0"
                height="0"
                alt="daylog"
                priority={true}
                className="logo-invert"
                style={{ width: 'auto', height: '28px' }}
              />
            </Link>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="rounded-full" asChild>
                <a href={REPOSITORY_URL} target="_blank" rel="noopener" aria-label={t('nav.github')}>
                  <GithubIcon className="h-5 w-5" />
                </a>
              </Button>
              <LocaleSwitcher />
              <NavThemeToggle />
              {!isLoggedIn && primaryCta.href !== '/login' && (
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex font-bold" asChild>
                  <Link href="/login">{t('nav.signIn')}</Link>
                </Button>
              )}
              <Button size="sm" className="ml-1 font-bold" asChild>
                <Link href={primaryCta.href}>{primaryCta.label}</Link>
              </Button>
            </div>
          </nav>
        </header>

        <main>
          <section className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0 -z-0" aria-hidden="true">
              <div className="absolute left-[-10%] top-[-20%] h-[50%] w-[40%] rounded-full bg-primary/5 blur-[120px]" />
              <div className="absolute bottom-[-10%] right-[-10%] h-[40%] w-[35%] rounded-full bg-primary/5 blur-[120px]" />
            </div>
            <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 md:px-6 md:pt-24 lg:px-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={FAST}
                className="mx-auto max-w-3xl text-center"
              >
                <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent-yellow" aria-hidden="true" />
                  {t('hero.eyebrow')}
                </p>
                <h1 className="mt-6 text-[36px] font-extrabold leading-[1.1] tracking-tight text-foreground md:text-[56px]">
                  {t('hero.title')}
                </h1>
                <p className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground md:text-lg">
                  {t('hero.description')}
                </p>
                <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Button size="lg" className="w-full font-bold sm:w-auto" asChild>
                    <Link href={primaryCta.href}>
                      {primaryCta.label}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" className="w-full font-bold sm:w-auto" asChild>
                    <a href="#self-host">{t('hero.secondaryCta')}</a>
                  </Button>
                </div>
                <p className="mt-6 text-[12px] font-medium uppercase text-muted-foreground/70">
                  {t('hero.meta', { version })}
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...FAST, delay: 0.08 }}
                className="mt-16"
              >
                <LandingPreview />
              </motion.div>
            </div>
          </section>

          <section id="features" className="border-t border-border bg-muted/40">
            <div className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-24 lg:px-8">
              <Reveal>
                <SectionHeading
                  label={t('features.label')}
                  title={t('features.title')}
                  description={t('features.description')}
                  centered
                />
              </Reveal>
              <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {FEATURES.map(({ key, icon: Icon }) => (
                  <li key={key}>
                    <Reveal className="h-full rounded-[20px] border border-border bg-card p-6 transition-colors hover:border-foreground/20">
                      <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-secondary text-foreground">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-5 text-base font-bold text-foreground">
                        {t(`features.items.${key}.title`)}
                      </h3>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {t(`features.items.${key}.description`)}
                      </p>
                    </Reveal>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section id="security" className="border-t border-border">
            <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 md:px-6 md:py-24 lg:grid-cols-2 lg:px-8">
              <Reveal>
                <SectionHeading
                  label={t('security.label')}
                  title={t('security.title')}
                  description={t('security.description')}
                />
                <ul className="mt-8 space-y-4">
                  {SECURITY_POINTS.map((point) => (
                    <li key={point} className="flex gap-3">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <span className="text-sm text-muted-foreground">
                        <strong className="font-bold text-foreground">
                          {t(`security.points.${point}.title`)}
                        </strong>{' '}
                        {t(`security.points.${point}.description`)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Reveal>
              <Reveal className="rounded-[20px] border border-border bg-card p-8 md:p-10">
                <span className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-primary text-primary-foreground">
                  <Lock className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="mt-6 text-[24px] font-bold tracking-tight text-foreground">
                  {t('security.cardTitle')}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t('security.cardDescription')}
                </p>
                <ul className="mt-8 flex flex-wrap gap-2">
                  {SECURITY_BADGES.map(({ label, className }) => (
                    <li
                      key={label}
                      className={`rounded-[6px] px-2.5 py-1 font-mono text-[12px] font-medium ${className}`}
                    >
                      {label}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </section>

          <section id="self-host" className="border-t border-border bg-muted/40">
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 py-20 md:px-6 md:py-24 lg:grid-cols-[1fr_1.2fr] lg:px-8">
              <Reveal>
                <SectionHeading
                  label={t('selfHost.label')}
                  title={t('selfHost.title')}
                  description={t('selfHost.description')}
                />
                <ol className="mt-8 space-y-5">
                  {(['download', 'configure', 'run'] as const).map((step, index) => (
                    <li key={step} className="flex gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[12px] border border-border bg-card text-sm font-bold text-foreground">
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-foreground">
                          {t(`selfHost.steps.${step}.title`)}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {t(`selfHost.steps.${step}.description`)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Reveal>
              <Reveal className="min-w-0 self-center">
                <InstallSnippet />
                <a
                  href={`${REPOSITORY_URL}#production-installation-docker-compose`}
                  target="_blank"
                  rel="noopener"
                  className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-foreground underline-offset-4 hover:underline"
                >
                  {t('selfHost.docs')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </Reveal>
            </div>
          </section>

          <section className="border-t border-border">
            <div className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-24 lg:px-8">
              <Reveal className="rounded-[20px] border-2 border-dashed border-border bg-secondary px-6 py-14 text-center md:px-12">
                <h2 className="text-[24px] font-bold tracking-tight text-foreground md:text-[32px]">
                  {t('cta.title')}
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
                  {t('cta.description')}
                </p>
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Button size="lg" className="w-full font-bold sm:w-auto" asChild>
                    <Link href={primaryCta.href}>{primaryCta.label}</Link>
                  </Button>
                  <Button size="lg" variant="ghost" className="w-full font-bold text-muted-foreground sm:w-auto" asChild>
                    <a href={REPOSITORY_URL} target="_blank" rel="noopener">
                      <GithubIcon className="mr-2 h-4 w-4" aria-hidden="true" />
                      {t('cta.github')}
                    </a>
                  </Button>
                </div>
              </Reveal>
            </div>
          </section>
        </main>

        {footer}
      </div>
    </MotionConfig>
  );
}
