import type { Metadata, Viewport } from 'next';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { LanguageProvider } from '../context/LanguageContext';
import AppShell from '../components/AppShell';
import '../index.css';

export const metadata: Metadata = {
  title: 'Lanswitch - Subtitrlar bilan Til O\'rganish Platformasi',
  description: 'YouTube va yuklangan videolar bilan interaktiv so\'z tahlili, grammatika va AI yordamchi',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <body className="antialiased select-none sm:select-auto">
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <AppShell>
                {children}
              </AppShell>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
