import { wordCount, type ArticleContent } from "./content-model";

export type PublicationCandidate = {
  title: string | null;
  slug: string | null;
  author_id: string | null;
  category_id: string | null;
  cover_image_id: string | null;
  cover_alt?: string | null;
  content: ArticleContent;
};

/** The same editorial prerequisites for the editor, list and scheduler. */
export function publicationProblem(article: PublicationCandidate): string | null {
  if (!article.title?.trim()) return "Add a headline before publishing.";
  if (!article.slug?.trim()) return "Add a URL slug before publishing.";
  if (wordCount(article.content) === 0) return "Add article text before publishing.";
  if (!article.author_id) return "Choose an author before publishing.";
  if (!article.category_id) return "Choose a section before publishing.";
  if (article.cover_image_id && !article.cover_alt?.trim()) {
    return "Add meaningful alt text for the cover before publishing.";
  }
  return null;
}
