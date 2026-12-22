import type { Metadata } from "next";
import { SiteLayout } from "~/components/site-layout";
import { siteMetadata } from "~/metadata";
import "~/app/globals.css";

// The one language with a prefix; English lives at the root, in (en). Any other first segment is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ locale: "zh" }];
}

export async function generateMetadata(): Promise<Metadata> {
  return siteMetadata("zh-CN");
}

export default function ChineseLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SiteLayout locale="zh-CN">{children}</SiteLayout>;
}
