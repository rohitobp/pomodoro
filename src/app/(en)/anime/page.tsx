import { mochiy } from "@/fonts/display";
import { zenMaru } from "@/fonts/text";
import { WorldPage } from "@/site/WorldPage";
import { metadataFor, viewportFor } from "@/site/metadata";

export const metadata = metadataFor("anime", "en");
export const viewport = viewportFor("anime");

export default function Page() {
  return (
    <div className={`${mochiy.variable} ${zenMaru.variable}`}>
      <WorldPage world="anime" locale="en" />
    </div>
  );
}
