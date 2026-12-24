import { gotisch } from "@/fonts/display";
import { grenze } from "@/fonts/text";
import { WorldPage } from "@/site/WorldPage";
import { metadataFor, viewportFor } from "@/site/metadata";

export const metadata = metadataFor("dark-fantasy", "es");
export const viewport = viewportFor("dark-fantasy");

export default function Page() {
  return (
    <div className={`${gotisch.variable} ${grenze.variable}`}>
      <WorldPage world="dark-fantasy" locale="es" />
    </div>
  );
}
