"use client";

import { useState } from "react";
import { ConfirmButton } from "@/components/ui/confirm-dialog";

export const defaultCopy = {
  title: "Delete mailbox ada@example.com?",
  description: "Its mail is removed for good and cannot be restored.",
  confirm: "Delete mailbox",
  cancel: "Cancel",
  trigger: "Delete mailbox",
  deleted: "Deleted",
  domainTrigger: "Remove domain",
  domainTitle: "Remove domain example.com?",
  domainDescription: "Its mailboxes, aliases and lists go with it, and mail to it bounces from now on.",
  domainConfirm: "Remove domain",
  domainType: "Type example.com to confirm",
  removed: "Removed",
};

/** An everyday destructive confirmation, and one for the hardest to undo, which waits for the name to be typed. */
export default function ConfirmDialogDemo({ copy: overrides = {} }: { copy?: Partial<typeof defaultCopy> } = {}) {
  const copy = { ...defaultCopy, ...overrides };
  const [done, setDone] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ConfirmButton
        variant="destructive"
        title={copy.title}
        description={copy.description}
        confirmLabel={copy.confirm}
        cancelLabel={copy.cancel}
        destructive
        onConfirm={() => setDone(copy.deleted)}
      >
        {copy.trigger}
      </ConfirmButton>
      <ConfirmButton
        title={copy.domainTitle}
        description={copy.domainDescription}
        confirmLabel={copy.domainConfirm}
        cancelLabel={copy.cancel}
        destructive
        confirmText="example.com"
        confirmTextLabel={copy.domainType}
        onConfirm={() => setDone(copy.removed)}
      >
        {copy.domainTrigger}
      </ConfirmButton>
      <span className="text-sm text-muted-foreground" role="status">
        {done}
      </span>
    </div>
  );
}
