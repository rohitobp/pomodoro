import { WorldPage } from "@/site/WorldPage";
import { metadataFor, viewportFor } from "@/site/metadata";

export const metadata = metadataFor("dark-fantasy", "es");
export const viewport = viewportFor("dark-fantasy");

export default function Page() {
  return <WorldPage world="dark-fantasy" locale="es" />;
}
