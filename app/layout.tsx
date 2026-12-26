import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk, Unbounded } from "next/font/google";
import { SiteNav } from "@/components/SiteNav";
import "./globals.css";

const display = Unbounded({ variable: "--face-display", subsets: ["latin"], weight: ["600"] });
const body = Schibsted_Grotesk({ variable: "--face-body", subsets: ["latin"], weight: ["400", "600"] });

export const metadata: Metadata = {
  title: { default: "Prithika, AI engineer", template: "%s, Prithika" },
  description: "AI engineer building on-device models and LLM systems that real people use. Walk through a small 3D city to find my work.",
};
export const viewport: Viewport = { themeColor: "#120E24" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <SiteNav />
        {children}
      </body>
    </html>
  );
}
