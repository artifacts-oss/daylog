'use client';

import { Button } from '@/components/ui/button';
import { REPOSITORY_URL } from '@/lib/landing';
import { FAST } from '@/lib/motion';
import { motion, type MotionValue, useReducedMotion } from 'framer-motion';
import { ArrowDown, GithubIcon, History, Lock, Terminal } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { type ReactNode, useRef } from 'react';
import { LANDING_PHOTOS, photoSrc } from '../lib/photos';
import LandingPreview from './LandingPreview';
import { PhotoCredit, type ScrollOffset, useParallax } from './ParallaxImage';

// Hero layers move while the hero scrolls out; the preview settles as it scrolls into view.
const HERO_SCROLL: ScrollOffset = ['start start', 'end start'];
const PREVIEW_SCROLL: ScrollOffset = ['start end', 'center center'];

const ENTRANCE = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } };

const AVATARS = [
  { initial: 'A', className: 'bg-accent-pink text-text-accent-pink' },
  { initial: 'M', className: 'bg-accent-yellow text-text-accent-yellow' },
  { initial: 'J', className: 'bg-primary text-primary-foreground' },
];

type LandingHeroProps = {
  version: string;
};

function FloatingChip({
  y,
  delay,
  className,
  children,
}: {
  y: MotionValue<number>;
  delay: number;
  className: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div style={{ y }} className={`absolute z-20 hidden md:block ${className}`}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={reduced ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, y: [0, -8, 0] }}
        transition={{
          opacity: { ...FAST, delay },
          scale: { ...FAST, delay },
          y: { duration: 6, repeat: Infinity, ease: 'easeInOut', delay },
        }}
        className="flex items-center gap-2.5 rounded-[12px] border border-border bg-card/90 px-3.5 py-2.5 text-sm font-bold text-foreground shadow-lg shadow-black/5 backdrop-blur-md"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export default function LandingHero({ version }: LandingHeroProps) {
  const t = useTranslations('LandingPage');
  const heroRef = useRef<HTMLElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const heroScroll = { offset: HERO_SCROLL };
  const backgroundY = useParallax(heroRef, [0, 220], heroScroll);
  const textY = useParallax(heroRef, [0, 120], heroScroll);
  const textOpacity = useParallax(heroRef, [1, 0.2], { ...heroScroll, rest: 1 });

  const previewScroll = { offset: PREVIEW_SCROLL };
  const tilt = useParallax(previewRef, [16, 0], previewScroll);
  const scale = useParallax(previewRef, [0.93, 1], { ...previewScroll, rest: 1 });
  const chipSlow = useParallax(previewRef, [60, -20]);
  const chipFast = useParallax(previewRef, [120, -60]);

  return (
    <section ref={heroRef} className="relative overflow-hidden">
      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 -top-10 h-[115%]"
        style={{ y: backgroundY }}
      >
        <Image
          src={photoSrc(LANDING_PHOTOS.hero, 2400)}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/55 via-background/85 to-background" />
      </motion.div>

      <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 md:px-6 md:pt-28 lg:px-8">
        <motion.div style={{ y: textY, opacity: textOpacity }}>
          <motion.div
            initial="hidden"
            animate="visible"
            transition={{ staggerChildren: 0.07 }}
            className="mx-auto max-w-3xl text-center"
          >
            <motion.p
              variants={ENTRANCE}
              transition={FAST}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-1 text-[12px] font-medium uppercase tracking-wide text-muted-foreground backdrop-blur-sm"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-accent-yellow" aria-hidden="true" />
              {t('hero.eyebrow')}
            </motion.p>
            <motion.h1
              variants={ENTRANCE}
              transition={FAST}
              className="mt-6 text-[40px] font-extrabold leading-[1.05] tracking-tight text-foreground md:text-[64px]"
            >
              {t('hero.title')}{' '}
              <span className="relative isolate inline-block">
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, delay: 0.35, ease: [0.23, 1, 0.32, 1] }}
                  className="absolute inset-x-0 -bottom-[0.06em] -z-10 h-[0.14em] origin-left rounded-full bg-accent-yellow"
                />
                {t('hero.titleHighlight')}
              </span>
            </motion.h1>
            <motion.p
              variants={ENTRANCE}
              transition={FAST}
              className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground md:text-lg"
            >
              {t('hero.description')}
            </motion.p>
            <motion.div
              variants={ENTRANCE}
              transition={FAST}
              className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              <Button size="lg" className="group w-full font-bold sm:w-auto" asChild>
                <a href="#self-host">
                  <Terminal className="mr-2 h-4 w-4" aria-hidden="true" />
                  {t('hero.installCta')}
                  <ArrowDown className="ml-2 h-4 w-4 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
                </a>
              </Button>
              <Button size="lg" variant="outline" className="w-full bg-card/60 font-bold backdrop-blur-sm sm:w-auto" asChild>
                <a href={REPOSITORY_URL} target="_blank" rel="noopener">
                  <GithubIcon className="mr-2 h-4 w-4" aria-hidden="true" />
                  {t('hero.githubCta')}
                </a>
              </Button>
            </motion.div>
            <motion.p
              variants={ENTRANCE}
              transition={FAST}
              className="mt-6 text-[12px] font-medium uppercase text-muted-foreground/70"
            >
              {t('hero.meta', { version })}
            </motion.p>
          </motion.div>
        </motion.div>

        <div ref={previewRef} className="relative mt-16" style={{ perspective: 1400 }}>
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25, ease: [0.23, 1, 0.32, 1] }}
          >
            <motion.div style={{ rotateX: tilt, scale, transformOrigin: 'center top' }}>
              <LandingPreview />
            </motion.div>
          </motion.div>

          <FloatingChip y={chipSlow} delay={0.6} className="left-0 top-10 lg:left-8">
            <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-primary text-primary-foreground">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            {t('hero.chips.encrypted')}
          </FloatingChip>
          <FloatingChip y={chipFast} delay={0.75} className="right-0 top-1/3 lg:right-6">
            <span className="flex -space-x-2" aria-hidden="true">
              {AVATARS.map(({ initial, className }) => (
                <span
                  key={initial}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-card text-[11px] font-bold ${className}`}
                >
                  {initial}
                </span>
              ))}
            </span>
            {t('hero.chips.live')}
          </FloatingChip>
          <FloatingChip y={chipSlow} delay={0.9} className="bottom-6 left-6 lg:left-24">
            <History className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            {t('hero.chips.history')}
          </FloatingChip>
        </div>
      </div>

      <PhotoCredit
        photo={LANDING_PHOTOS.hero}
        className="absolute right-4 top-20 hidden text-muted-foreground/80 md:block"
      />
    </section>
  );
}
