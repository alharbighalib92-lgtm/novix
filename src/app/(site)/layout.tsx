import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { VisitPing } from "@/components/site/visit-ping";
import { ChatWidget } from "@/components/chat/widget";
import { BUSINESS_LD, jsonLd } from "@/lib/seo";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(BUSINESS_LD)} />
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <ChatWidget />
      <VisitPing />
    </>
  );
}
