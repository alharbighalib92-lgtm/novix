import type { Metadata } from "next";
import { Suspense } from "react";
import { Login } from "./login";
export const metadata: Metadata = { title: "تسجيل الدخول | Sign in", robots: { index: false } };
export default function Page() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}
