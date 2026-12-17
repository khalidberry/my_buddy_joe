import { OpeningRoll } from "@/components/opening-roll";
import { OpeningTable } from "@/components/opening-table";

export default async function Opening({ searchParams }: PageProps<"/">) {
  const { v } = await searchParams;
  return v === "2" ? <OpeningRoll /> : <OpeningTable />;
}
