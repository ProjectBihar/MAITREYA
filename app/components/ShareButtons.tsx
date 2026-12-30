import { BASE_URL } from "../../lib/site";
import { appendLangParam, t, type Locale } from "../../lib/i18n";

type Props = { slug: string; title: string; locale?: Locale };

export default function ShareButtons({ slug, title, locale = "en" }: Props) {
  const shareUrl =
    locale === "en"
      ? `${BASE_URL}/journal/${slug}`
      : appendLangParam(`${BASE_URL}/journal/${slug}`, locale);
  const url = encodeURIComponent(shareUrl);
  const text = encodeURIComponent(title);

  const links = [
    {
      name: t(locale, "share.x"),
      href: `https://twitter.com/intent/tweet?url=${url}&text=${text}`,
      icon: (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18.9 2H22l-6.77 7.74L23.2 22h-6.23l-4.88-6.38L6.5 22H3.34l7.24-8.28L2.4 2h6.39l4.41 5.83L18.9 2Zm-1.1 18.13h1.73L7.86 3.77H6.01L17.8 20.13Z" />
        </svg>
      ),
    },
    {
      name: t(locale, "share.facebook"),
      href: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      icon: (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M13.5 21v-7.5h2.52l.48-3H13.5V8.57c0-.87.24-1.46 1.49-1.46h1.59V4.42c-.28-.04-1.22-.12-2.32-.12-2.3 0-3.87 1.4-3.87 3.97v2.23H8v3h2.39V21h3.11Z" />
        </svg>
      ),
    },
    {
      name: t(locale, "share.whatsapp"),
      href: `https://wa.me/?text=${text}%20${url}`,
      icon: (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12.04 2a9.9 9.9 0 0 0-8.51 14.94L2 22l5.2-1.49A9.9 9.9 0 1 0 12.04 2Zm0 1.8a8.1 8.1 0 1 1-4.13 15.06l-.3-.18-3.04.87.88-2.96-.2-.31A8.1 8.1 0 0 1 12.04 3.8ZM8.7 7.06c-.19 0-.5.07-.76.35-.26.28-1 .98-1 2.38 0 1.4 1.02 2.76 1.17 2.95.14.19 2 3.2 4.96 4.36 2.45.97 2.95.78 3.48.73.53-.05 1.72-.7 1.96-1.38.24-.68.24-1.26.17-1.38-.07-.12-.26-.19-.54-.33-.28-.14-1.72-.85-1.98-.94-.27-.1-.46-.14-.66.14-.19.28-.75.94-.92 1.13-.17.19-.34.21-.63.07-.29-.14-1.2-.44-2.29-1.41-.85-.75-1.42-1.69-1.59-1.97-.16-.29-.01-.44.13-.58.14-.14.3-.36.45-.54.14-.19.19-.32.28-.5.1-.19.05-.35-.02-.49-.07-.14-.63-1.55-.88-2.11-.22-.53-.45-.46-.63-.47l-.55-.01Z" />
        </svg>
      ),
    },
    {
      name: t(locale, "share.linkedin"),
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
      icon: (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6.94 8.5v11H3.56v-11h3.38Zm.22-3.19a1.9 1.9 0 1 1-3.82 0 1.91 1.91 0 0 1 3.82 0ZM20.5 13.37v6.13h-3.37v-5.74c0-1.44-.52-2.43-1.81-2.43-.99 0-1.58.67-1.84 1.31-.09.23-.12.56-.12.89v5.97H10s.05-9.69 0-10.7h3.36v1.52c.45-.69 1.25-1.68 3.04-1.68 2.22 0 4.1 1.45 4.1 4.73Z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="share-row" aria-label={t(locale, "share.aria")}>
      {links.map((link) => (
        <a
          key={link.name}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          className="share-btn"
          aria-label={link.name}
          title={link.name}
        >
          {link.icon}
        </a>
      ))}
    </div>
  );
}
