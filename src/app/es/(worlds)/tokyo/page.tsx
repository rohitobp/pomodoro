import { dela } from "@/fonts/display";
import { WorldPage } from "@/site/WorldPage";
import { metadataFor, viewportFor } from "@/site/metadata";

export const metadata = metadataFor("tokyo", "es");
export const viewport = viewportFor("tokyo");

export default function Page() {
  return (
    <div className={dela.variable}>
      <WorldPage world="tokyo" locale="es" />
    </div>
  );
}
