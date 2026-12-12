'use client';

import { Button } from '@/components/ui/button';
import { REPOSITORY_URL } from '@/lib/landing';
import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

const RELEASE_URL = `${REPOSITORY_URL}/releases/latest/download`;

export const INSTALL_COMMANDS = [
  `wget ${RELEASE_URL}/docker-compose.yml`,
  `wget ${RELEASE_URL}/default.env.example -O .env`,
  'docker compose up -d',
];

export default function InstallSnippet() {
  const t = useTranslations('LandingPage');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_COMMANDS.join('\n'));
      setCopied(true);
    } catch {
      // Clipboard unavailable (insecure context): the commands stay selectable.
    }
  };

  return (
    <div className="overflow-hidden rounded-[20px] border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border py-2 pl-5 pr-2">
        <span className="text-[12px] font-medium uppercase text-muted-foreground">
          {t('selfHost.terminal')}
        </span>
        <Button variant="ghost" size="sm" onClick={copy} className="font-bold">
          {copied ? (
            <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
          ) : (
            <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />
          )}
          <span aria-live="polite">{copied ? t('selfHost.copied') : t('selfHost.copy')}</span>
        </Button>
      </div>
      <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-7 text-foreground">
        {INSTALL_COMMANDS.map((command) => (
          <code key={command} className="block whitespace-pre">
            <span className="select-none text-muted-foreground">$ </span>
            {command}
          </code>
        ))}
      </pre>
    </div>
  );
}
