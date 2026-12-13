import TAX from "../../data/taxonomy.json";
import type { Section } from "./sections";

export const TAG_TR: Readonly<Record<string, string>> = Object.assign({}, ...TAX.branches.map(b => b.tags));
export const tagName = (t: string): string => TAG_TR[t] || t;

/** Bir dalın etiketleri (taxonomy sırasıyla). */
export const tagsOf = (s: Section): string[] => Object.keys(TAX.branches.find(b => b.id === s)?.tags || {});
