import { notFound } from "next/navigation";
import { GovTrackApp } from "@/components/GovTrackApp";
import { SLUG_TO_NAV } from "@/lib/routes";

export default async function SectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const navKey = SLUG_TO_NAV[section];
  if (!navKey) {
    notFound();
  }
  return <GovTrackApp initialActive={navKey} />;
}
