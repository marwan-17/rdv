import type { Metadata } from "next";
import { Demo } from "./Demo";

export const metadata: Metadata = { title: "Design system", robots: { index: false, follow: false } };

export default function PageDesign() {
  return <main><Demo /></main>;
}
