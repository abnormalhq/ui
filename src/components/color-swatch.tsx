import { getTranslations } from "next-intl/server";
import { CopyButton } from "@/components/ui/copy-button";

export async function CopyToken({ value }: { value: string }) {
  const t = await getTranslations("Common");
  return (
    <CopyButton
      text={value}
      label={t("copyValue", { value })}
      copiedLabel={t("copied")}
      failedLabel={t("copyFailed")}
    />
  );
}

/** Follow the theme with CSS while copying the reference that works in either theme. */
export function ColorSwatch({ color }: { color: { name: string; reference: string; light: string; dark: string } }) {
  return (
    <div className="min-w-0">
      <div className="h-14 rounded-control border border-border" style={{ backgroundColor: color.reference }} />
      <div className="mt-2 flex items-start justify-between gap-1">
        <div className="min-w-0 font-mono text-xs">
          <p className="font-medium [overflow-wrap:anywhere]">{color.name}</p>
          <p className="mt-0.5 text-muted-foreground">
            <span className="dark:hidden">{color.light}</span>
            <span className="hidden dark:inline">{color.dark}</span>
          </p>
        </div>
        <CopyToken value={color.reference} />
      </div>
    </div>
  );
}
