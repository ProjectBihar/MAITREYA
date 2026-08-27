import PublicHeader from "../../components/PublicHeader";

export default function NewsletterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <PublicHeader backHref="/" />
      {children}
    </>
  );
}
