import type { Metadata, Viewport } from "next";
import { Baloo_2, Outfit, Silkscreen } from "next/font/google";
import { Boot } from "@/components/Boot";
import { Effects } from "@/components/Effects";
import { SiteHeader } from "@/components/SiteHeader";
import { Taskbar } from "@/components/Taskbar";
import { cursor } from "@/lib/icons";
import { RESTORE } from "@/lib/restore";
import "./globals.css";

const display = Baloo_2({ variable: "--face-display", subsets: ["latin"], weight: ["800"] });
const pixel = Silkscreen({ variable: "--face-pixel", subsets: ["latin"], weight: "400" });
const body = Outfit({ variable: "--face-body", subsets: ["latin"], weight: ["400", "600"] });

/** One cursor per kind of window. The stylesheet decides where each one shows. */
const cursors = {
  "--cur-read": cursor("magnifier", 5, 6),
  "--cur-lift": cursor("dumbbell", 7, 7),
  "--cur-write": cursor("pencil", 1, 14),
  "--cur-post": cursor("letter", 7, 7),
  "--cur-bite": cursor("cookie", 7, 7),
} as React.CSSProperties;

export const metadata: Metadata = {
  title: { default: "Prithikashri Kannan, AI engineer", template: "%s, Prithikashri Kannan" },
  description: "AI engineer building things real people use. Speech and language AI at Toku, plus a rep counter you can try to fool.",
};
export const viewport: Viewport = { themeColor: "#120E24" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${pixel.variable} ${body.variable}`} suppressHydrationWarning>
      <body style={cursors}>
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
