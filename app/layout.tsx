import type { Metadata } from "next";
import { TRPCReactProvider } from "@/utils/trpc/provider";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: { default: "Untitled", template: "%s · Untitled" },
  description: "A daily fill-in-the-blank game for your friend groups",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <TRPCReactProvider>{children}</TRPCReactProvider>
      </body>
    </html>
  );
}
