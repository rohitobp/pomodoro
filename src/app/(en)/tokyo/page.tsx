import { dela } from "@/fonts/display";
import { WorldPage } from "@/site/WorldPage";
import { metadataFor, viewportFor } from "@/site/metadata";

export const metadata = metadataFor("tokyo", "en");
export const viewport = viewportFor("tokyo");

export default function Page() {
  return (
    <div className={dela.variable}>
      <WorldPage world="tokyo" locale="en" />
    </div>
  );
}
