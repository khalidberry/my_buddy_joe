import { UserButton } from "@clerk/nextjs";
import Link from "next/link";

export function TopBar({ here }: { here: "today" | "answer" }) {
  const link = (on: boolean) =>
    `py-2 underline-offset-6 ${on ? "font-bold underline decoration-3" : "text-[var(--quiet)] hover:text-[var(--say)]"}`;
  return (
    <nav className="relative z-20 mx-auto flex w-full max-w-2xl items-center gap-6 px-6 pt-4">
      <Link href="/today" className={link(here === "today")}>
        Today
      </Link>
      <Link href="/answer" className={link(here === "answer")}>
        The roll
      </Link>
      <span className="ml-auto">
        <UserButton />
      </span>
    </nav>
  );
}
