import type { ArticleWithData } from "../../lib/types";
import HomeLead from "./HomeLead";

export default async function HomeLeadSlot({
  leadPromise,
}: {
  leadPromise: Promise<ArticleWithData | null>;
}) {
  const leadArticle = await leadPromise;

  if (!leadArticle) {
    return null;
  }

  return <HomeLead article={leadArticle} />;
}
