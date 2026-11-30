import { DefaultMark } from "@/components/ui/default-mark";
import { Field, FieldControl, FieldHint, FieldLabel, SwitchField } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const defaultCopy = {
  default: "Default",
  retention: "Keep deleted mail",
  days7: "7 days",
  days30: "30 days",
  days90: "90 days",
  density: "Row height",
  comfortable: "Comfortable",
  compact: "Compact",
  readReceipts: "Send read receipts",
  readReceiptsDescription: "Tell the sender when you open their message.",
  readReceiptsDefault: "Default: off",
  attachmentLimit: "Largest attachment",
  attachmentLimitHint: "In megabytes, up to 150.",
  attachmentLimitDefault: "Default: 25 MB",
};

const retentionOptions = [
  { value: "7", label: "days7" },
  { value: "30", label: "days30" },
  { value: "90", label: "days90" },
] as const;
const DEFAULT_RETENTION = "30";
const DEFAULT_DENSITY = "comfortable";
const DEFAULT_ATTACHMENT_LIMIT = 25;

export default function DefaultMarkDemo({ copy: overrides = {} }: { copy?: Partial<typeof defaultCopy> } = {}) {
  const copy = { ...defaultCopy, ...overrides };
  const mark = (value: string, fallback: string) =>
    value === fallback ? <DefaultMark>{copy.default}</DefaultMark> : undefined;
  return (
    <div className="grid w-full max-w-sm gap-6">
      <Field>
        <FieldLabel>{copy.retention}</FieldLabel>
        <Select defaultValue="90">
          {/* The label's id goes to the trigger: Select itself renders no element to take it. */}
          <FieldControl>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
          </FieldControl>
          <SelectContent>
            {retentionOptions.map(({ value, label }) => (
              <SelectItem key={value} value={value} mark={mark(value, DEFAULT_RETENTION)}>
                {copy[label]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <RadioGroup defaultValue="compact" aria-label={copy.density}>
        {(["comfortable", "compact"] as const).map((value) => (
          <div key={value} className="flex items-center gap-3">
            <RadioGroupItem value={value} id={`default-mark-${value}`} />
            <Label htmlFor={`default-mark-${value}`} className="gap-2">
              {copy[value]}
              {mark(value, DEFAULT_DENSITY)}
            </Label>
          </div>
        ))}
      </RadioGroup>
      <SwitchField
        name="read-receipts"
        label={copy.readReceipts}
        description={copy.readReceiptsDescription}
        defaultMark={copy.readReceiptsDefault}
      />
      <Field>
        <FieldLabel>{copy.attachmentLimit}</FieldLabel>
        <FieldControl>
          <Input name="limit" type="number" defaultValue={DEFAULT_ATTACHMENT_LIMIT} className="w-24" />
        </FieldControl>
        <FieldHint defaultMark={copy.attachmentLimitDefault}>{copy.attachmentLimitHint}</FieldHint>
      </Field>
    </div>
  );
}
