/*
 * Fire-and-forget cache invalidation from admin client components.
 * Never blocks or throws on the write path — worst case the public
 * page waits out the 60s ISR window.
 */
export function revalidatePublic(
  paths: string[],
  tags: string[] = ["story-cards", "taxonomy"]
): void {
  void fetch("/api/revalidate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paths, tags }),
    keepalive: true,
  }).catch(() => undefined);
}

/** Standard invalidation set for a single article change. */
export function revalidateArticle(slug?: string | null): void {
  const paths = ["/", "/journal"];

  if (slug) {
    paths.push(`/journal/${slug}`);
  }

  revalidatePublic(paths);
}
