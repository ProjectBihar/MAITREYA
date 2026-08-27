/** Skip obvious bots and automated clients from view-count RPC. */
export function isLikelyBotUserAgent(userAgent: string | null): boolean {
  if (!userAgent) return true;

  const ua = userAgent.toLowerCase();

  const patterns = [
    "bot",
    "spider",
    "crawl",
    "slurp",
    "curl",
    "wget",
    "python-requests",
    "headless",
    "preview",
    "facebookexternalhit",
    "whatsappbot",
    "telegrambot",
    "linkedinbot",
    "slackbot",
    "discordbot",
    "googlebot",
    "bingbot",
    "yandex",
    "baiduspider",
    "duckduckbot",
    "semrush",
    "ahrefs",
    "petalbot",
  ];

  return patterns.some((pattern) => ua.includes(pattern));
}
