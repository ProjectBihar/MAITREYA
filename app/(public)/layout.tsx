import { Suspense } from "react";
import Footer from "../components/Footer";

/** Shared footer for all public routes — persists across client navigations. */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </>
  );
}
