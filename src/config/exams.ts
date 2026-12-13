export type ExamKind = "general" | "placement";
export const EXAM_NAME: Record<ExamKind, string> = { general: "Genel test", placement: "Seviye testi" };
// Genel test: her daldan ağırlığına göre, 101 → 401 sıralı. Seviye testi: her daldan biri kolay (101/201), biri zor (301/401).
export const EXAM_SIZE: Record<ExamKind, number> = { general: 40, placement: 26 };
export const EXAM_MIN: Record<ExamKind, number> = { general: 50, placement: 30 };
export const isExamKind = (x: unknown): x is ExamKind => typeof x === "string" && Object.hasOwn(EXAM_NAME, x);
