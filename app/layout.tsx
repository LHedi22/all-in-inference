import type { Metadata, Viewport } from "next";
import { Cinzel, Inter, JetBrains_Mono, Monoton } from "next/font/google";
import { MotionProvider } from "@/components/casino/motion-provider";
import "./globals.css";

const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["600", "700"] });
const monoton = Monoton({ variable: "--font-monoton", subsets: ["latin"], weight: "400" });
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "greek"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin", "greek"] });

export const metadata: Metadata = {
  title: "All-In Inference",
  description: "Do you know your odds? A poker probability game — points only, no real money.",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cinzel.variable} ${monoton.variable} ${inter.variable} ${jetbrains.variable} h-full`}
    >
      <body className="bg-casino-floor flex min-h-full flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
