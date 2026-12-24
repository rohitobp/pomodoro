import { mochiy } from "@/fonts/display";
import { zenMaru } from "@/fonts/text";
import { WorldPage } from "@/site/WorldPage";

export default function Page() {
  return (
    <div className={`${mochiy.variable} ${zenMaru.variable}`}>
      <WorldPage world="anime" locale="es" />
    </div>
  );
}
