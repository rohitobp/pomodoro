import { dela } from "@/fonts/display";
import { WorldPage } from "@/site/WorldPage";

export default function Page() {
  return (
    <div className={dela.variable}>
      <WorldPage world="tokyo" locale="es" />
    </div>
  );
}
