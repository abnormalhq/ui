import { designMarkdown } from "~/design";
import { markdownResponse } from "~/markdown";

export const dynamic = "force-static";

export function GET() {
  return markdownResponse(designMarkdown());
}
