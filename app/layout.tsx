import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-atkinson" });

export const metadata: Metadata = {
  title: "Joe, the spare roll",
  description: "A buddy for people with IBD. Nothing you tell him is awkward.",
};
export const viewport: Viewport = { themeColor: "#2b2a4c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${atkinson.variable}`}
      data-light="evening"
      suppressHydrationWarning
    >
      <body>
        {/* Sets the room's light from the person's own clock, and remembers their time zone, before anything is drawn. */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string, no user input
          dangerouslySetInnerHTML={{
            __html:
              "var h=new Date().getHours();document.documentElement.dataset.light=h>=5&&h<17?'morning':'evening';document.cookie='tz='+encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)+';path=/;max-age=31536000;samesite=lax'",
          }}
        />
        <ClerkProvider
          appearance={{
            variables: {
              colorPrimary: "#2b2a4c",
              colorBackground: "#fff7ea",
              colorForeground: "#2a1f2d",
              borderRadius: "6px",
              fontFamily: "var(--font-atkinson)",
            },
          }}
        >
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
