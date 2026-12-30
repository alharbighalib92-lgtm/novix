import type { Metadata, Viewport } from "next";
import { Geist, Unbounded, Readex_Pro, IBM_Plex_Sans_Arabic, Bebas_Neue } from "next/font/google";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import { SITE } from "@/lib/seo";
import { publicData } from "@/server/public";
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
  metadataBase: new URL(SITE),
  title: {
    default: "NOVIX — Design. Develop. Automate.",
    template: "%s · NOVIX",
  },
  description:
    "NOVIX استوديو رقمي سعودي للمواقع والمتاجر والتطبيقات والهوية البصرية والموشن جرافيكس وحلول الذكاء الاصطناعي. اختر باقتك وتابع مشروعك خطوة بخطوة. Websites, stores, apps, branding and AI.",
  openGraph: {
    title: "NOVIX — Design. Develop. Automate.",
    description: "We turn ideas into digital products and technical solutions that make a difference.",
    type: "website",
  },
  /** Proof that the site is ours, for the business verification platform. It has to stay in <head>. */
  verification: {
    google: "Aw-if6aMFIILcuC1ZEyIT_EPFe__gXL2DY6o7ojqCAI",
    other: { "domain-verification": "6e99be2b3f648dc709313552dd43973ee1d7485aa0fc89e2457c3ec5fe05568c" },
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

/**
 * The page arrives in Arabic. For someone who chose English, the words and direction used to swap in front of them;
 * now the page waits, unseen, until it's in their language (4 seconds at most, in case the scripts can't load).
 */
const WAIT_FOR_LANGUAGE = `try{if(JSON.parse(localStorage.getItem("novix-store-v1")).state.locale==="en"){var d=document.documentElement;d.lang="en";d.dir="ltr";d.style.visibility="hidden";setTimeout(function(){d.style.visibility=""},4000)}}catch(e){}`;

/** The services and prices in the pages are read again at least this often, and at once when the owner changes them. */
export const revalidate = 600;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${geist.variable} ${unbounded.variable} ${readex.variable} ${plexAr.variable} ${bebas.variable} ${riyal.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: WAIT_FOR_LANGUAGE }} />
      </head>
      <body className="min-h-full flex flex-col">
        <Providers data={await publicData()}>{children}</Providers>
      </body>
    </html>
  );
}
