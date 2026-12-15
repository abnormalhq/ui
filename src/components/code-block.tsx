import { getTranslations } from "next-intl/server";
import { CodeBlock as RegistryCodeBlock } from "@/components/ui/code-block";
import { CopyButton } from "@/components/ui/copy-button";
import { type CodeLang, highlight } from "~/highlight";
import { InstallCommand } from "./install-command";

export async function CodeBlock({ code, lang }: { code: string; lang: CodeLang }) {
  const t = await getTranslations("Common");
  const copy = { label: t("copy"), copiedLabel: t("copied"), failedLabel: t("copyFailed") };
  if (lang === "bash" && code.startsWith("pnpm dlx shadcn@latest add ")) {
    return <InstallCommand command={code.slice("pnpm dlx ".length)} managerLabel={t("packageManager")} copy={copy} />;
  }
  return (
    <RegistryCodeBlock language={lang} action={<CopyButton {...copy} />}>
      <span dangerouslySetInnerHTML={{ __html: await highlight(code, lang) }} />
    </RegistryCodeBlock>
  );
}
