import { UserButton } from "@clerk/nextjs";
import { db } from "@/lib/supabase";

export default async function Today() {
  const { error } = await db().from("people").select("user_id");
  return (
    <main className="p-8">
      <UserButton />
      <p>{error ? "Joe can't reach his notes yet." : "You're in."}</p>
    </main>
  );
}
