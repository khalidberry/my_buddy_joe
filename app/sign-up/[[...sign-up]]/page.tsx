import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-6 px-4 py-10">
      <h1 className="font-joe text-3xl font-semibold">Let's get you a key to the place.</h1>
      <SignUp fallbackRedirectUrl="/meet" signInUrl="/sign-in" />
    </main>
  );
}
