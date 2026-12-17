import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-6 px-4 py-10">
      <h1 className="font-joe text-3xl font-semibold">There you are. Come in.</h1>
      <SignIn fallbackRedirectUrl="/today" signUpUrl="/sign-up" />
    </main>
  );
}
