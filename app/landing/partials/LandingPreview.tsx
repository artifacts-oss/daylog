'use client';

import { FileText, Heart, Home, LayoutGrid, Share2, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';

const BOARDS = [
  { key: 'roadmap', tone: 'bg-accent-pink', notes: 12 },
  { key: 'journal', tone: 'bg-accent-yellow', notes: 48 },
  { key: 'wiki', tone: 'bg-secondary', notes: 23 },
] as const;

const NOTES = ['release', 'standup'] as const;

const SIDEBAR_ICONS = [Home, LayoutGrid, Star, Share2, Heart];

// Decorative, static rendition of the dashboard built from the app's own tokens.
export default function LandingPreview() {
  const t = useTranslations('LandingPage');

  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-5xl overflow-hidden rounded-[20px] border border-border bg-card shadow-xl shadow-black/5 dark:shadow-none"
    >
      <div className="flex items-center gap-1.5 border-b border-border px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-border" />
        <span className="h-2.5 w-2.5 rounded-full bg-border" />
        <span className="h-2.5 w-2.5 rounded-full bg-border" />
      </div>
      <div className="flex">
        <div className="hidden w-[64px] shrink-0 flex-col items-center gap-3 border-r border-border bg-muted/60 py-6 sm:flex">
          {SIDEBAR_ICONS.map((Icon, index) => (
            <span
              key={index}
              className={`flex h-9 w-9 items-center justify-center rounded-[12px] ${
                index === 0 ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
              }`}
            >
              <Icon className="h-4 w-4" />
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1 p-6 text-left md:p-10">
          <p className="text-[12px] font-medium uppercase text-muted-foreground/70">
            {t('preview.breadcrumb')}
          </p>
          <p className="mt-2 text-[24px] font-extrabold tracking-tight text-foreground md:text-[30px]">
            {t('preview.title')}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{t('preview.description')}</p>

          <p className="mt-8 text-sm font-bold text-foreground">{t('preview.boards')}</p>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
            {BOARDS.map(({ key, tone, notes }, index) => (
              <div
                key={key}
                className={`overflow-hidden rounded-[20px] border border-border bg-card ${
                  index === 2 ? 'hidden md:block' : ''
                }`}
              >
                <div className={`h-16 ${tone}`} />
                <div className="p-3">
                  <p className="truncate text-sm font-bold text-foreground">
                    {t(`preview.boardNames.${key}`)}
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    {t('preview.notesCount', { count: notes })}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-8 text-sm font-bold text-foreground">{t('preview.notes')}</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {NOTES.map((note, index) => (
              <div key={note} className="rounded-[20px] border border-border bg-card p-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <p className="truncate text-sm font-bold text-foreground">
                    {t(`preview.noteTitles.${note}`)}
                  </p>
                </div>
                <div className="mt-3 space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-secondary" />
                  <div className="h-2 w-4/5 rounded-full bg-secondary" />
                  <div className="h-2 w-3/5 rounded-full bg-secondary" />
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-[12px] font-medium uppercase text-muted-foreground/70">
                    {t('preview.updated')}
                  </span>
                  {index === 0 && (
                    <span className="flex items-center gap-1.5 rounded-full bg-accent-pink px-2 py-0.5 text-[11px] font-semibold text-text-accent-pink">
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {t('preview.editing')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
