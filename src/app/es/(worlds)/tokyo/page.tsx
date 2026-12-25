import { WorldPage } from "@/site/WorldPage";
import { metadataFor, viewportFor } from "@/site/metadata";

export const metadata = metadataFor("tokyo", "es");
export const viewport = viewportFor("tokyo");

export default function Page() {
  return <WorldPage world="tokyo" locale="es" />;
}
