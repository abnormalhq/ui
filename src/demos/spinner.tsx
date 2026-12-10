import { Button } from "@/components/ui/button";
import { LoadingState, Spinner } from "@/components/ui/spinner";

export const defaultCopy = { saving: "Saving", loadingMailboxes: "Loading mailboxes…", searching: "Searching…" };

export default function SpinnerDemo({ copy: overrides = {} }: { copy?: Partial<typeof defaultCopy> } = {}) {
  const copy = { ...defaultCopy, ...overrides };
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center gap-4">
        <Spinner />
        <Button disabled>
          <Spinner />
          {copy.saving}
        </Button>
      </div>
      <div className="flex h-56 flex-col rounded-panel border border-border">
        <LoadingState>{copy.loadingMailboxes}</LoadingState>
      </div>
      <div className="rounded-panel border border-border">
        <LoadingState variant="compact">{copy.searching}</LoadingState>
      </div>
    </div>
  );
}
