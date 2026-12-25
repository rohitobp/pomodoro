import { Privacy } from "@/site/Privacy";
import { metadataFor, viewportFor } from "@/site/metadata";

export const metadata = metadataFor("privacy", "en");
export const viewport = viewportFor("privacy");

export default function Page() {
  return <Privacy locale="en" />;
}
