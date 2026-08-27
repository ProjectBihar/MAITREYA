import { BASE_URL } from "../../lib/site";

type Props = { slug: string; title: string };

export default function ShareButtons({ slug, title }: Props) {
  const url = `${BASE_URL}/journal/${slug}`;
  const href = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`;

  return (
    <p className="share-essay">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        Share this essay
      </a>
    </p>
  );
}
