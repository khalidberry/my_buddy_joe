import { redirect } from "next/navigation";
import { Today } from "@/components/today";
import { getRecord, today } from "@/lib/record";

export default async function TodayPage() {
  const record = await getRecord();
  if (!record) redirect("/meet");
  return <Today initial={record} serverToday={await today()} />;
}
