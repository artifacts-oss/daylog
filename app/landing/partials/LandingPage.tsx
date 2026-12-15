'use client';

import LocaleSwitcher from '@/components/LocaleSwitcher';
import NavThemeToggle from '@/components/NavThemeToggle';
import { Button } from '@/components/ui/button';
import { REPOSITORY_URL } from '@/lib/landing';
import {
  MotionConfig,
  motion,
  type Transition,
  useScroll,
  useSpring,
  type Variants,
} from 'framer-motion';
import {
  ArrowRight,
  ArrowUp,
  Check,
  GithubIcon,
  HardDrive,
  History,
  KeyRound,
  Lock,
  Search,
  Share2,
  Terminal,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { ReactNode } from 'react';
import { LANDING_PHOTOS } from '../lib/photos';
import FeatureShowcase from './FeatureShowcase';
import InstallSnippet from './InstallSnippet';
import LandingHero from './LandingHero';
import ParallaxImage, { PhotoCredit } from './ParallaxImage';

// Boards, editor and collaboration have their own showcase rows above the grid.
const FEATURES: { key: string; icon: LucideIcon }[] = [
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
];

// Slower sibling of FAST for content entering on scroll.
const REVEAL: Transition = { duration: 0.4, ease: [0.23, 1, 0.32, 1] };

const GRID: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};
const GRID_ITEM: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: REVEAL },
};

type LandingPageProps = {
  isLoggedIn: boolean;
  registrationAllowed: boolean;
  version: string;
  footer?: ReactNode;
};

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-64px' }}
      transition={REVEAL}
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
      <h2 className="mt-3 text-[24px] md:text-[36px] font-bold tracking-tight text-foreground">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base text-muted-foreground">{description}</p>
      )}
    </div>
  );
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-accent-yellow"
    />
  );
}

export default function LandingPage({
  isLoggedIn,
  registrationAllowed,
  version,
  footer,
}: LandingPageProps) {
  const t = useTranslations('LandingPage');

  const primaryCta = registrationAllowed
    ? { href: '/register', label: t('nav.getStarted') }
    : { href: '/login', label: t('nav.signIn') };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-background text-foreground">
        <ScrollProgress />
        <header className="sticky top-0 z-40 border-b border-border bg-background/75 backdrop-blur-md">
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
              {!isLoggedIn && (
                <>
                  {primaryCta.href !== '/login' && (
                    <Button variant="ghost" size="sm" className="hidden sm:inline-flex font-bold" asChild>
                      <Link href="/login">{t('nav.signIn')}</Link>
                    </Button>
                  )}
                  <Button size="sm" className="ml-1 font-bold" asChild>
                    <Link href={primaryCta.href}>{primaryCta.label}</Link>
                  </Button>
                </>
              )}
            </div>
          </nav>
        </header>

        <main>
          <LandingHero version={version} />

          <section id="highlights" className="overflow-hidden border-t border-border">
            <div className="mx-auto max-w-7xl px-4 py-24 md:px-6 md:py-32 lg:px-8">
              <Reveal>
                <SectionHeading
                  label={t('showcase.label')}
                  title={t('showcase.title')}
                  description={t('showcase.description')}
                  centered
                />
              </Reveal>
              <div className="mt-20">
                <FeatureShowcase />
              </div>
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
              <motion.ul
                variants={GRID}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-64px' }}
                className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {FEATURES.map(({ key, icon: Icon }) => (
                  <motion.li
                    key={key}
                    variants={GRID_ITEM}
                    className="group h-full rounded-[20px] border border-border bg-card p-6 transition-[border-color,transform] duration-200 hover:-translate-y-1 hover:border-foreground/20"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-secondary text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-base font-bold text-foreground">
                      {t(`features.items.${key}.title`)}
                    </h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {t(`features.items.${key}.description`)}
                    </p>
                  </motion.li>
                ))}
              </motion.ul>
            </div>
          </section>

          <section id="security" className="overflow-hidden border-t border-border">
            <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-20 md:px-6 md:py-28 lg:grid-cols-2 lg:px-8">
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
              <Reveal>
                <ParallaxImage
                  photo={LANDING_PHOTOS.encryption}
                  alt={t('photos.alt.encryption')}
                  strength={64}
                  credit={false}
                  className="aspect-[4/5] rounded-[20px] border border-border sm:aspect-[4/3] lg:aspect-[4/5]"
                >
                  <div className="absolute inset-x-4 bottom-4 rounded-[20px] border border-border bg-card/90 p-6 backdrop-blur-md md:inset-x-6 md:bottom-6 md:p-8">
                    <span className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-primary text-primary-foreground">
                      <Lock className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <p className="mt-5 text-[24px] font-bold tracking-tight text-foreground">
                      {t('security.cardTitle')}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {t('security.cardDescription')}
                    </p>
                    <ul className="mt-6 flex flex-wrap gap-2">
                      {SECURITY_BADGES.map(({ label, className }) => (
                        <li
                          key={label}
                          className={`rounded-[6px] px-2.5 py-1 font-mono text-[12px] font-medium ${className}`}
                        >
                          {label}
                        </li>
                      ))}
                    </ul>
                  </div>
                </ParallaxImage>
                <PhotoCredit photo={LANDING_PHOTOS.encryption} className="mt-3 text-right text-muted-foreground" />
              </Reveal>
            </div>
          </section>

          {/* Scoped `dark` class: the section keeps the dark tokens over its photo in either theme. */}
          <section id="self-host" className="dark relative scroll-mt-16 overflow-hidden text-foreground">
            <ParallaxImage
              photo={LANDING_PHOTOS.selfHost}
              alt={t('photos.alt.selfHost')}
              strength={140}
              sizes="100vw"
              className="absolute inset-0"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/85 to-background/60" />
            </ParallaxImage>
            <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 py-24 md:px-6 md:py-32 lg:grid-cols-[1fr_1.2fr] lg:px-8">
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
                  className="group mt-4 inline-flex items-center gap-1 text-sm font-semibold text-foreground underline-offset-4 hover:underline"
                >
                  {t('selfHost.docs')}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </a>
              </Reveal>
            </div>
          </section>

          <section className="border-t border-border">
            <div className="mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-24 lg:px-8">
              <Reveal className="relative overflow-hidden rounded-[20px] border-2 border-dashed border-border bg-secondary px-6 py-16 text-center md:px-12">
                <motion.div
                  aria-hidden="true"
                  animate={{ x: [0, -60, 0], y: [0, 40, 0] }}
                  transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent-yellow/30 blur-3xl"
                />
                <motion.div
                  aria-hidden="true"
                  animate={{ x: [0, 70, 0], y: [0, -30, 0] }}
                  transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-accent-pink/50 blur-3xl"
                />
                <div className="relative">
                  <h2 className="text-[24px] font-bold tracking-tight text-foreground md:text-[36px]">
                    {t('cta.title')}
                  </h2>
                  <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
                    {t('cta.description')}
                  </p>
                  <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <Button size="lg" className="group w-full font-bold sm:w-auto" asChild>
                      <a href="#self-host">
                        <Terminal className="mr-2 h-4 w-4" aria-hidden="true" />
                        {t('hero.installCta')}
                        <ArrowUp className="ml-2 h-4 w-4 transition-transform group-hover:-translate-y-0.5" aria-hidden="true" />
                      </a>
                    </Button>
                    <Button size="lg" variant="ghost" className="w-full font-bold text-muted-foreground sm:w-auto" asChild>
                      <a href={REPOSITORY_URL} target="_blank" rel="noopener">
                        <GithubIcon className="mr-2 h-4 w-4" aria-hidden="true" />
                        {t('cta.github')}
                      </a>
                    </Button>
                  </div>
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
