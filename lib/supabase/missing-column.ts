/*
 * "That column isn't there yet."
 *
 * Several read paths select columns introduced by a migration that may not
 * have been applied to the environment they are pointed at — the founder runs
 * migrations by hand in the Supabase SQL editor, so code and schema can be
 * separated for a while. Rather than take the whole page down for a column
 * that only *decorates* the row, those paths retry with the older column list.
 *
 * That only works if both dialects are recognised:
 *
 *   PGRST204 — PostgREST's own "not found in the schema cache" code, which is
 *              what some versions report for an unknown column;
 *   42703    — Postgres' SQLSTATE for UndefinedColumn, which others pass
 *              through unchanged (this is what a missing articles.og_title
 *              actually looks like).
 *
 * The tolerance is deliberately narrow: it applies only to the select being
 * retried, and a failed retry is still thrown. A real mistake in a column
 * name therefore fails loudly rather than silently dropping data.
 */

const MISSING_COLUMN_CODES = new Set(["PGRST204", "42703"]);
const MISSING_TABLE_CODES = new Set(["42P01", "PGRST205"]);

export function isMissingColumn(
  error: { code?: string } | null | undefined
): boolean {
  return typeof error?.code === "string" && MISSING_COLUMN_CODES.has(error.code);
}

export function isMissingTable(
  error: { code?: string } | null | undefined
): boolean {
  return typeof error?.code === "string" && MISSING_TABLE_CODES.has(error.code);
}

export function isMissingSchema(
  error: { code?: string } | null | undefined
): boolean {
  return isMissingColumn(error) || isMissingTable(error);
}
