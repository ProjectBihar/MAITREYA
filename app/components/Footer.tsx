import Link from "next/link";

export default function Footer() {
  return (
    <footer className="publication-footer publication-width">
      <div className="publication-logo">
        Project Bihar Journal
      </div>

      <div>
        <p>
          Ideas, evidence, and stories for Bihar’s
          next chapter.
        </p>

        <small>
          © 2026 Project Bihar Journal
        </small>
      </div>

      <div>
        <p>Explore</p>

        <Link href="/">
          Home
        </Link>
      </div>

      <div>
        <p>Follow</p>

        <a
          href="https://x.com/ProjectBihar"
          target="_blank"
          rel="noopener noreferrer"
        >
          X / Twitter
        </a>
      </div>
    </footer>
  );
}
