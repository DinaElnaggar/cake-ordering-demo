import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import { getT } from "@/lib/i18n";
import DemoBanner from "@/components/DemoBanner";
import { Providers } from "@/components/Providers";

const cairo = Cairo({ variable: "--font-cairo", subsets: ["latin", "arabic"] });

export const metadata: Metadata = {
  title: "Sweet Layers | Cake ordering demo",
  description: "Live demo of a cake ordering website with admin dashboard.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { lang } = await getT();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${cairo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers lang={lang}>
          <DemoBanner />
          {children}
        </Providers>
      </body>
    </html>
  );
}
