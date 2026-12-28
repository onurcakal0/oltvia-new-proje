import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'OLTVIA Platform',
  description: 'B2B/B2C Yapay Zeka Destekli Eğitim Platformu',
};

/**
 * Temayı ilk boyamadan önce uygular. Kayıtlı tercih koyuysa sayfa, tema durumu yüklenene
 * kadar gizli kalır (theme-pending); böylece açık tema bir an parlayıp kaybolmaz.
 */
const THEME_SCRIPT = `(function(){try{var h=document.documentElement,d=localStorage.getItem('oltvia-theme')==='dark';h.classList.toggle('dark',d);h.classList.toggle('light',!d);if(d){h.classList.add('theme-pending');setTimeout(function(){h.classList.remove('theme-pending')},3000)}}catch(e){}})()`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" className="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="bg-background text-foreground min-h-screen antialiased transition-colors duration-300">
        {children}
      </body>
    </html>
  );
}
