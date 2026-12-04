import type { Metadata } from "next";
import { Pixelify_Sans, Silkscreen } from "next/font/google";
import { TRPCReactProvider } from "@/utils/trpc/provider";
import "@/styles/globals.css";

const pixelify = Pixelify_Sans({
  subsets: ["latin"],
  variable: "--font-pixelify",
});
const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-silkscreen",
});

export const metadata: Metadata = {
  title: { default: "POSSE", template: "%s · POSSE" },
  description: "A fill-in-the-blank game for your friend groups",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${pixelify.variable} ${silkscreen.variable}`}>
      <body>
        <TRPCReactProvider>{children}</TRPCReactProvider>
      </body>
    </html>
  );
}
