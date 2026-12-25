import type { Metadata, Viewport } from "next";
import { Geist, Unbounded, Readex_Pro, IBM_Plex_Sans_Arabic, Bebas_Neue } from "next/font/google";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const readex = Readex_Pro({ variable: "--font-readex", subsets: ["arabic", "latin"], weight: ["300", "400", "500", "600", "700"] });
const bebas = Bebas_Neue({ variable: "--font-bebas", subsets: ["latin"], weight: "400" });
const plexAr = IBM_Plex_Sans_Arabic({ variable: "--font-plex-ar", subsets: ["arabic"], weight: ["400", "500", "600", "700"] });
/** The official riyal symbol, and nothing else: every other character comes from the fonts above. */
const riyal = localFont({
  variable: "--font-riyal",
  src: [
    { path: "./fonts/saudi-riyal-regular.woff2", weight: "400" },
    { path: "./fonts/saudi-riyal-bold.woff2", weight: "700" },
  ],
  display: "block",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20C1" }, { prop: "size-adjust", value: "116%" }],
});

export const metadata: Metadata = {
  title: {
    default: "NOVIX — Design. Develop. Automate.",
    template: "%s · NOVIX",
  },
  description:
    "NOVIX is a digital studio for websites, online stores, UI/UX, brand identity, AI solutions and business automation. Choose a package, pay online and track your project live.",
  openGraph: {
    title: "NOVIX — Design. Develop. Automate.",
    description: "We turn ideas into digital products and technical solutions that make a difference.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${geist.variable} ${unbounded.variable} ${readex.variable} ${plexAr.variable} ${bebas.variable} ${riyal.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
