import { setRequestLocale } from "next-intl/server";
import OverviewPage from "~/site-pages/overview";

export default function Page() {
  setRequestLocale("zh-CN");
  return <OverviewPage locale="zh-CN" />;
}
