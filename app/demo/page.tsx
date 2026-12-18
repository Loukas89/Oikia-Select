import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isPublicSite } from "@/lib/site-settings";
import DemoWorkspace from "@/components/demo/workspace";
export const metadata: Metadata = {
  title: "Interactive demo",
  robots: { index: false, follow: false },
};
export default function DemoPage() {
  if (isPublicSite) notFound();
  return <DemoWorkspace />;
}
