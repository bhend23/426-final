import type { Metadata } from "next";
import { Pixelify_Sans } from "next/font/google";
import { TRPCReactProvider } from "@/utils/trpc/provider";
import "@/styles/globals.css";

const pixelify = Pixelify_Sans({
  subsets: ["latin"],
  variable: "--font-pixelify",
});

export const metadata: Metadata = {
  title: { default: "POSSE", template: "%s · POSSE" },
  description: "A daily fill-in-the-blank game for your friend groups",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={pixelify.variable}>
      <body>
        <TRPCReactProvider>{children}</TRPCReactProvider>
      </body>
    </html>
  );
}
