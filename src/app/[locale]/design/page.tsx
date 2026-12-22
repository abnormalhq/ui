import type { Metadata } from "next";
import DesignPage from "~/site-pages/design-page";
import { pageMetadata } from "~/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("zh-CN", "design");
}

export default function Page() {
  return <DesignPage locale="zh-CN" />;
}
