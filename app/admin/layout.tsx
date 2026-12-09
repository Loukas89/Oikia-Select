import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "CRM",
  robots: { index: false, follow: false },
};

export default function CrmLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#f7f5ef] px-5 py-12 text-[#102f35]">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm font-semibold">Oikia Select CRM</Link>
        {children}
      </div>
    </main>
  );
}
