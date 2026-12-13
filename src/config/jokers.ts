import type { Section } from "./sections";

export type JokerId = "bigo" | "kernel" | "architect" | "fast";

export interface Joker { id: JokerId; name: string; desc: string; need: number; label: string; secs?: readonly Section[] }

// Ustalıkla açılan jokerler: oyundaki ödül, o alanı çalışmaya bağlanır.
export const JOKERS: readonly Joker[] = [
  { id: "bigo",      name: "Big-O Gözü",    desc: "Algoritma ve veri yapısı sorularında çip ×2.",            need: 20, label: "algoritma / veri yapısı sorusu doğru", secs: ["algo", "ds", "math"] },
  { id: "kernel",    name: "Çekirdek",      desc: "İşletim sistemi, eşzamanlılık ve mimari sorularında çip ×2.", need: 20, label: "sistem sorusu doğru", secs: ["os", "conc", "arch"] },
  { id: "architect", name: "Mimar",         desc: "Dağıtık sistem, veritabanı ve yazılım müh. sorularında çip ×2.", need: 20, label: "tasarım sorusu doğru", secs: ["dist", "db", "se"] },
  { id: "fast",      name: "Hızlı Düşünür", desc: "401 ve 402 sorularında par +30 sn.",                       need: 10, label: "401/402 sorusu par altında doğru" }
];
