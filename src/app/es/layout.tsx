import type { ReactNode } from "react";
import { Document } from "@/site/Document";

export default function Layout({ children }: { children: ReactNode }) {
  return <Document locale="es">{children}</Document>;
}
