import { WorldPage } from "@/site/WorldPage";
import { metadataFor, viewportFor } from "@/site/metadata";

export const metadata = metadataFor("anime", "en");
export const viewport = viewportFor("anime");

export default function Page() {
  return <WorldPage world="anime" locale="en" />;
}
