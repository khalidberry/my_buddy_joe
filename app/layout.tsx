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
    <html lang="en" className={`${bricolage.variable} ${atkinson.variable}`}>
      <body>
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
