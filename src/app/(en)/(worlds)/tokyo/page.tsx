import { WorldPage } from "@/site/WorldPage";
import { metadataFor, viewportFor } from "@/site/metadata";

export const metadata = metadataFor("tokyo", "en");
export const viewport = viewportFor("tokyo");

export default function Page() {
  return <WorldPage world="tokyo" locale="en" />;
}
