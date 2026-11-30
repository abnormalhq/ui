import { markdownResponse, overviewMarkdown } from "~/markdown";

export const dynamic = "force-static";

export function GET() {
  return markdownResponse(overviewMarkdown());
}
