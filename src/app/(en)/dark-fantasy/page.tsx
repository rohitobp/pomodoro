import { gotisch } from "@/fonts/display";
import { grenze } from "@/fonts/text";
import { WorldPage } from "@/site/WorldPage";

export default function Page() {
  return (
    <div className={`${gotisch.variable} ${grenze.variable}`}>
      <WorldPage world="dark-fantasy" locale="en" />
    </div>
  );
}
