"use client";

import { useEffect, useState } from "react";
import { useLocale } from "./LocaleProvider";

export default function SkipLink() {
  const { tr } = useLocale();
  const [target, setTarget] = useState("#main-content");

  useEffect(() => {
    const check = () => {
      setTarget(document.getElementById("article-content") ? "#article-content" : "#main-content");
    };
    check();
    window.addEventListener("popstate", check);
    return () => window.removeEventListener("popstate", check);
  }, []);

  return (
    <a href={target} className="skip-link">
      {tr("site.skipToContent")}
    </a>
  );
}
