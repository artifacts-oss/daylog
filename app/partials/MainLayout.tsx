'use client';

import { ThemeProvider } from 'next-themes';
import { PropsWithChildren, useEffect, useState } from 'react';

type Props = PropsWithChildren<{ nonce?: string }>;

export default function MainLayout({ children, nonce }: Props) {
  const [mounted, setMounted] = useState(false);

  // useEffect only runs on the client, so now we can safely show the UI
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <ThemeProvider attribute="class" nonce={nonce}>
      {children}
    </ThemeProvider>
  );
}
