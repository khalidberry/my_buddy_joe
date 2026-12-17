import { redirect } from "next/navigation";
import { Meet } from "@/components/meet";
import { getRecord, today } from "@/lib/record";

export default async function MeetPage() {
  if (await getRecord()) redirect("/today");
  return <Meet today={await today()} />;
}
