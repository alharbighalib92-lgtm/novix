import { Portal } from "./portal";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Portal>{children}</Portal>;
}
