import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import DemoBanner from "@/components/DemoBanner";
import { Providers } from "@/components/Providers";

const cairo = Cairo({ variable: "--font-cairo", subsets: ["latin", "arabic"] });

export const metadata: Metadata = {
  title: "Sweet Layers | Cake ordering demo",
  description: "Live demo of a cake ordering website with admin dashboard.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning className={`${cairo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>
          <DemoBanner />
          {children}
        </Providers>
      </body>
    </html>
  );
}
