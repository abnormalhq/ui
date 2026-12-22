import type { Metadata } from "next";
import GalleryPage from "~/site-pages/gallery-page";
import { pageMetadata } from "~/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("zh-CN", "gallery");
}

export default function Page() {
  return <GalleryPage locale="zh-CN" />;
}
