'use client';

import { cn } from '@/lib/utils';
import {
  type LandingPhoto,
  photoPageUrl,
  photoSrc,
  photographerUrl,
} from '../lib/photos';
import {
  type MotionValue,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { type ReactNode, type RefObject, useRef } from 'react';

export type ScrollOffset = NonNullable<Parameters<typeof useScroll>[0]>['offset'];

// Maps the target's scroll progress to `range`; held at `rest` when the user prefers reduced motion.
export function useParallax(
  target: RefObject<HTMLElement | null>,
  range: [number, number],
  { rest = 0, offset = ['start end', 'end start'] }: { rest?: number; offset?: ScrollOffset } = {},
): MotionValue<number> {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target, offset });
  return useTransform(scrollYProgress, [0, 1], reduced ? [rest, rest] : range);
}

export function PhotoCredit({ photo, className }: { photo: LandingPhoto; className?: string }) {
  const t = useTranslations('LandingPage');
  return (
    <p className={cn('text-[11px] font-medium', className)}>
      {t('photos.by')}{' '}
      <a href={photographerUrl(photo)} target="_blank" rel="noopener" className="underline-offset-2 hover:underline">
        {photo.author}
      </a>{' '}
      {t('photos.on')}{' '}
      <a href={photoPageUrl(photo)} target="_blank" rel="noopener" className="underline-offset-2 hover:underline">
        Unsplash
      </a>
    </p>
  );
}

type ParallaxImageProps = {
  photo: LandingPhoto;
  alt: string;
  className?: string;
  // Pixels the photo travels across the viewport; the frame bleeds by the same amount.
  strength?: number;
  sizes?: string;
  priority?: boolean;
  credit?: boolean;
  creditSide?: 'left' | 'right';
  children?: ReactNode;
};

export default function ParallaxImage({
  photo,
  alt,
  className,
  strength = 48,
  sizes = '(min-width: 1024px) 50vw, 100vw',
  priority = false,
  credit = true,
  creditSide = 'right',
  children,
}: ParallaxImageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const y = useParallax(ref, [-strength, strength]);

  return (
    <div ref={ref} className={cn('relative overflow-hidden', className)}>
      <motion.div className="absolute inset-x-0" style={{ y, top: -strength, bottom: -strength }}>
        <Image
          src={photoSrc(photo, 1600)}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      </motion.div>
      {children}
      {credit && (
        <PhotoCredit
          photo={photo}
          className={cn(
            'absolute bottom-3 z-10 rounded-full bg-black/45 px-2.5 py-1 text-white/90 backdrop-blur-sm',
            creditSide === 'right' ? 'right-4' : 'left-4',
          )}
        />
      )}
    </div>
  );
}
