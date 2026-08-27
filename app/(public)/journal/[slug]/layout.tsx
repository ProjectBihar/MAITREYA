import PublicHeader from "../../../components/PublicHeader";
import ReadingProgress from "../../../components/ReadingProgress";
import ViewCounter from "../../../components/ViewCounter";

export default function ArticleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { slug: string };
}) {
  return (
    <main id="main-content">
      <ReadingProgress />
      <ViewCounter slug={params.slug} />
      <PublicHeader backHref="/" />
      {children}
    </main>
  );
}
