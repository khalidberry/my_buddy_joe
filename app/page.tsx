import Link from "next/link";

export default function Opening() {
  return (
    <main className="grid min-h-dvh place-content-center gap-6 px-6">
      <h1 className="font-joe text-5xl font-semibold">I'm Joe. I'm the spare roll.</h1>
      <Link className="underline" href="/sign-up">
        Come in
      </Link>
    </main>
  );
}
