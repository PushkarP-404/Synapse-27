import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Synapse '27 · Beyond the Horizon",
    template: "%s | Synapse '27",
  },
};

export const viewport: Viewport = {
  themeColor: "#23160D",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
