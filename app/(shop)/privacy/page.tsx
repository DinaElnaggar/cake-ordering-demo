"use client";
import { useApp } from "@/components/Providers";

export default function PrivacyPage() {
  const { t } = useApp();
  return (
    <div className="wrap py-16 md:py-24">
      <h1 className="h-page">{t.privacyTitle}</h1>
      <div className="mt-14 max-w-2xl space-y-12">
        {t.privacyBody.map(([title, text]) => (
          <section key={title}><h2 className="text-2xl">{title}</h2><p className="mt-3 text-lg">{text}</p></section>
        ))}
      </div>
    </div>
  );
}
