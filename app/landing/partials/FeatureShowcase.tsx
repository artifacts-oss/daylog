'use client';

import { FAST } from '@/lib/motion';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, LayoutGrid, MousePointer2, PenLine, Users, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useRef } from 'react';
import { LANDING_PHOTOS } from '../lib/photos';
import ParallaxImage, { useParallax } from './ParallaxImage';

type ShowcaseKey = 'boards' | 'editor' | 'collaboration';

const ITEMS: { key: ShowcaseKey; icon: LucideIcon }[] = [
  { key: 'boards', icon: LayoutGrid },
  { key: 'editor', icon: PenLine },
  { key: 'collaboration', icon: Users },
];

const POINTS = ['one', 'two'] as const;

const OVERLAY_CARD =
  'rounded-[20px] border border-border bg-card/90 p-4 text-foreground shadow-xl shadow-black/10 backdrop-blur-md';

function BoardsOverlay() {
  const t = useTranslations('LandingPage');
  const cards = [
    { name: t('preview.boardNames.roadmap'), count: 12, tone: 'bg-accent-pink', rotate: -5 },
    { name: t('preview.boardNames.journal'), count: 48, tone: 'bg-accent-yellow', rotate: 4 },
  ];
  return (
    <div className="flex gap-3">
      {cards.map(({ name, count, tone, rotate }) => (
        <div
          key={name}
          className={`${OVERLAY_CARD} w-44 overflow-hidden p-0`}
          style={{ transform: `rotate(${rotate}deg)` }}
        >
          <div className={`h-12 ${tone}`} />
          <div className="p-3">
            <p className="truncate text-sm font-bold">{name}</p>
            <p className="text-[12px] text-muted-foreground">
              {t('preview.notesCount', { count })}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function EditorOverlay() {
  const t = useTranslations('LandingPage');
  return (
    <div className={`${OVERLAY_CARD} w-64 font-mono text-[12px] leading-6`}>
      <p className="font-bold">
        <span className="text-muted-foreground">## </span>
        {t('showcase.snippet.heading')}
      </p>
      <p>
        <span className="text-muted-foreground">- [x] </span>
        <span className="line-through decoration-muted-foreground">{t('showcase.snippet.done')}</span>
      </p>
      <p>
        <span className="text-muted-foreground">- [ ] </span>
        {t('showcase.snippet.todo')}
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 1.1, repeat: Infinity }}
          className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 bg-foreground"
        />
      </p>
    </div>
  );
}

function CollaborationOverlay() {
  const t = useTranslations('LandingPage');
  const reduced = useReducedMotion();
  return (
    <div className="relative">
      <div className={`${OVERLAY_CARD} flex items-center gap-3`}>
        <span className="flex -space-x-2" aria-hidden="true">
          {[
            ['A', 'bg-accent-pink text-text-accent-pink'],
            ['M', 'bg-accent-yellow text-text-accent-yellow'],
            ['J', 'bg-primary text-primary-foreground'],
          ].map(([initial, tone]) => (
            <span
              key={initial}
              className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-card text-[12px] font-bold ${tone}`}
            >
              {initial}
            </span>
          ))}
        </span>
        <span className="flex items-center gap-2 text-sm font-bold">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-text-accent-pink opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-text-accent-pink" />
          </span>
          {t('hero.chips.live')}
        </span>
      </div>
      <motion.div
        aria-hidden="true"
        animate={reduced ? undefined : { x: [0, 36, 12, 0], y: [0, -18, 10, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-9 right-4 flex items-start gap-1"
      >
        <MousePointer2 className="h-5 w-5 fill-text-accent-pink text-text-accent-pink" />
        <span className="rounded-[6px] bg-text-accent-pink px-1.5 py-0.5 text-[11px] font-bold text-white">
          Mia
        </span>
      </motion.div>
    </div>
  );
}

const OVERLAYS: Record<ShowcaseKey, () => ReactNode> = {
  boards: BoardsOverlay,
  editor: EditorOverlay,
  collaboration: CollaborationOverlay,
};

function ShowcaseRow({ item, index }: { item: (typeof ITEMS)[number]; index: number }) {
  const t = useTranslations('LandingPage');
  const ref = useRef<HTMLDivElement>(null);
  const overlayY = useParallax(ref, [70, -70]);
  const reversed = index % 2 === 1;
  const Overlay = OVERLAYS[item.key];
  const Icon = item.icon;

  return (
    <div ref={ref} className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <motion.div
        initial={{ opacity: 0, x: reversed ? 32 : -32 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
        className={`relative ${reversed ? 'lg:order-2' : ''}`}
      >
        <ParallaxImage
          photo={LANDING_PHOTOS[item.key]}
          alt={t(`photos.alt.${item.key}`)}
          creditSide={reversed ? 'right' : 'left'}
          className="aspect-[4/3] rounded-[20px] border border-border"
        />
        <motion.div
          style={{ y: overlayY }}
          className={`absolute -bottom-6 hidden sm:block ${reversed ? '-left-2 lg:-left-10' : '-right-2 lg:-right-10'}`}
        >
          <Overlay />
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ ...FAST, delay: 0.1 }}
        className={reversed ? 'lg:order-1' : ''}
      >
        <p className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
          <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-secondary text-foreground">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          {t(`showcase.items.${item.key}.label`)}
        </p>
        <h3 className="mt-4 text-[24px] font-bold tracking-tight text-foreground md:text-[32px]">
          {t(`showcase.items.${item.key}.title`)}
        </h3>
        <p className="mt-4 text-base text-muted-foreground">
          {t(`showcase.items.${item.key}.description`)}
        </p>
        <ul className="mt-6 space-y-3">
          {POINTS.map((point) => (
            <li key={point} className="flex gap-3 text-sm text-foreground">
              <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {t(`showcase.items.${item.key}.points.${point}`)}
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}

export default function FeatureShowcase() {
  return (
    <div className="space-y-24 md:space-y-32">
      {ITEMS.map((item, index) => (
        <ShowcaseRow key={item.key} item={item} index={index} />
      ))}
    </div>
  );
}
