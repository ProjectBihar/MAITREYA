import PublicHeader from "../../components/PublicHeader";

/** Default masthead for browse surfaces (home, archive, search, static pages). */
export default function BrowseLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <PublicHeader />
      {children}
    </>
  );
}
