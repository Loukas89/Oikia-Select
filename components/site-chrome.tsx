"use client";
import { usePathname } from "next/navigation";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
export function SiteChrome({ position }: { position: "header" | "footer" }) {
  const path = usePathname();
  if (path === "/demo" || path === "/demo/") return null;
  return position === "header" ? <SiteHeader /> : <SiteFooter />;
}
