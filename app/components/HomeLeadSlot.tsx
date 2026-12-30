import type { ArticleWithData } from "../../lib/types";
import type { Locale } from "../../lib/i18n/config";
import HomeLead from "./HomeLead";

export default async function HomeLeadSlot({
  leadPromise,
  locale = "en",
}: {
  leadPromise: Promise<ArticleWithData | null>;
  locale?: Locale;
}) {
  const leadArticle = await leadPromise;

  if (!leadArticle) {
    return null;
  }

  return <HomeLead article={leadArticle} locale={locale} />;
}
