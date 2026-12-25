import { Credits } from "@/site/Credits";
import { metadataFor, viewportFor } from "@/site/metadata";

export const metadata = metadataFor("credits", "es");
export const viewport = viewportFor("credits");

export default function Page() {
  return <Credits locale="es" />;
}
