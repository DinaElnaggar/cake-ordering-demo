import { cookies } from "next/headers";
import { dict, type Lang } from "./dict";

export async function getT() {
  const lang: Lang = (await cookies()).get("lang")?.value === "ar" ? "ar" : "en";
  return { lang, t: dict[lang] };
}
