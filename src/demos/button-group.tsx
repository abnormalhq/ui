"use client";

import { ChevronDownIcon, PlayIcon, SendIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";

export const defaultCopy = {
  launch: "Quick launch",
  launchMore: "More ways to launch",
  launchSeveral: "Launch several…",
  launchWithSettings: "Launch with other settings…",
  send: "Send",
  sendMore: "More ways to send",
  sendLater: "Send later…",
  sendAndArchive: "Send and archive",
};

export default function ButtonGroupDemo({ copy: overrides = {} }: { copy?: Partial<typeof defaultCopy> } = {}) {
  const copy = { ...defaultCopy, ...overrides };
  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* A split button: the action itself, and a menu of its other forms. */}
      <ButtonGroup>
        <Button variant="outline">
          <PlayIcon />
          {copy.launch}
        </Button>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <IconButton variant="outline" label={copy.launchMore}>
              <ChevronDownIcon />
            </IconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>{copy.launchSeveral}</DropdownMenuItem>
            <DropdownMenuItem>{copy.launchWithSettings}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>
      <ButtonGroup>
        <Button>
          <SendIcon />
          {copy.send}
        </Button>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <IconButton label={copy.sendMore}>
              <ChevronDownIcon />
            </IconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>{copy.sendLater}</DropdownMenuItem>
            <DropdownMenuItem>{copy.sendAndArchive}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>
    </div>
  );
}
