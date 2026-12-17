import { redirect } from "next/navigation";
import { Roll } from "@/components/roll";
import { getRecord, today } from "@/lib/record";

export default async function AnswerPage() {
  const record = await getRecord();
  if (!record) redirect("/meet");
  return <Roll initial={record} serverToday={await today()} />;
}
