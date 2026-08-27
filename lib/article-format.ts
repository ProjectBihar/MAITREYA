export const ARTICLE_FORMATS = [
  "essay",
  "reportage",
  "interview",
  "analysis",
  "review",
] as const;

export type ArticleFormat = (typeof ARTICLE_FORMATS)[number];

const LABELS: Record<ArticleFormat, string> = {
  essay: "Essay",
  reportage: "Reportage",
  interview: "Interview",
  analysis: "Analysis",
  review: "Review",
};

export function formatArticleLabel(
  format: string | null | undefined
): string {
  if (format && format in LABELS) {
    return LABELS[format as ArticleFormat];
  }
  return LABELS.essay;
}

export function isArticleFormat(value: string): value is ArticleFormat {
  return (ARTICLE_FORMATS as readonly string[]).includes(value);
}
