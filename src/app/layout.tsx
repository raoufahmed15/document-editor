import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DocSpace",
  description: "Your workspace for ideas and collaboration.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
