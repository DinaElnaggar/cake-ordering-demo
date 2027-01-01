import type { Metadata } from "next";
import { Alexandria } from "next/font/google";
import "./globals.css";
import DemoBanner from "@/components/DemoBanner";
import { Providers } from "@/components/Providers";

const alexandria = Alexandria({ variable: "--font-alexandria", subsets: ["latin", "arabic"] });

export const metadata: Metadata = {
  title: "Mazaq | Snacks by the carton",
  description: "Demo of a snack maker's website with a wholesale ordering portal and dashboard.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning className={`${alexandria.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>
          <DemoBanner />
          {children}
        </Providers>
      </body>
    </html>
  );
}
