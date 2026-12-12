import { designMarkdown } from "~/design";
import { markdownResponse } from "~/markdown";

export const dynamic = "force-static";

export async function GET() {
  return markdownResponse(await designMarkdown());
}
