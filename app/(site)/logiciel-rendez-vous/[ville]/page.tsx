import { PageVille, metaVille } from "@/components/site/Pages";
import { VILLES } from "@/lib/site/contenu";

export const dynamicParams = false;
export function generateStaticParams() { return VILLES.map((v) => ({ ville: v.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ ville: string }> }) { return metaVille((await params).ville); }
export default async function Page({ params }: { params: Promise<{ ville: string }> }) { return <PageVille slug={(await params).ville} />; }
