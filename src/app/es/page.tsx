import { Landing } from "@/site/Landing";
import { metadataFor, viewportFor } from "@/site/metadata";

export const metadata = metadataFor("home", "es");
export const viewport = viewportFor("home");

export default function Page() {
  return <Landing locale="es" />;
}
