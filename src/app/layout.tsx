import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'CONTIGO 24/7 — Navegación en Salud', template: '%s · CONTIGO 24/7' },
  description: 'Plataforma de acompañamiento y navegación en salud para Colombia',
  robots: { index: false, follow: false }, // private app: nothing here belongs in search results
  referrer: 'no-referrer',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

// System font stack: no request to Google Fonts at build or run time (faster, works offline, no third-party tracking)
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
