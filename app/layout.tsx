import type { Metadata, Viewport } from "next";
import { Baloo_2, Outfit, Silkscreen } from "next/font/google";
import { Boot } from "@/components/Boot";
import { Effects } from "@/components/Effects";
import { SiteHeader } from "@/components/SiteHeader";
import { Taskbar } from "@/components/Taskbar";
import { RESTORE } from "@/lib/restore";
import "./globals.css";

const display = Baloo_2({ variable: "--face-display", subsets: ["latin"], weight: ["800"] });
const pixel = Silkscreen({ variable: "--face-pixel", subsets: ["latin"], weight: "400" });
const body = Outfit({ variable: "--face-body", subsets: ["latin"], weight: ["400", "600"] });

export const metadata: Metadata = {
  title: { default: "Prithika, AI engineer", template: "%s, Prithika" },
  description: "AI engineer building things real people use. Speech and language AI at Toku, plus a rep counter you can try to fool.",
};
export const viewport: Viewport = { themeColor: "#120E24" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${pixel.variable} ${body.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: RESTORE }} />
        <SiteHeader />
        {children}
        <Taskbar />
        <Boot />
        <Effects />
      </body>
    </html>
  );
}
