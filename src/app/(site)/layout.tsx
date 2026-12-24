import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { VisitPing } from "@/components/site/visit-ping";
import { ChatWidget } from "@/components/chat/widget";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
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
