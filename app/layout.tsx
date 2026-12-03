import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import "./site.css";

// Archivo is variable in width and weight; the name on the home page adjusts both.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
// Only used inside the small red size tags.
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: "500", variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Diya Adhikari · Designer and developer", template: "%s · Diya Adhikari" },
  description:
    "Diya Adhikari designs interfaces and builds them: research data, hiring, a neighborhood store's shelf. Austin, Texas.",
  openGraph: { type: "website", siteName: "Diya Adhikari" },
};

// Runs before hydration so the correct theme is painted on first frame.
// White is the default; dark only applies once someone picks it with the toggle.
const themeScript = `(function(){try{var s=localStorage.getItem('theme');document.documentElement.setAttribute('data-theme',s==='dark'?'dark':'light');}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${archivo.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link
          href="https://api.fontshare.com/v2/css?f[]=satoshi@300,400,500,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-accent focus:text-white focus:px-4 focus:py-3 focus:text-label focus:uppercase focus:tracking-[0.14em]"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
