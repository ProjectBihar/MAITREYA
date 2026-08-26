#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "==> Installing npm dependencies"
npm ci

echo "==> Installing Playwright Chromium (QA browser scripts)"
npx playwright install --with-deps chromium

echo "==> Materializing .env.local from environment secrets"
missing=()
for var in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY; do
  if [[ -z "${!var:-}" ]]; then
    missing+=("$var")
  fi
done

if (( ${#missing[@]} > 0 )); then
  echo "ERROR: Missing required secrets: ${missing[*]}"
  echo "Add them in the Cloud Agent environment settings, then rerun install."
  exit 1
fi

{
  printf 'NEXT_PUBLIC_SUPABASE_URL=%s\n' "$NEXT_PUBLIC_SUPABASE_URL"
  printf 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=%s\n' "$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
  if [[ -n "${ADMIN_EMAILS:-}" ]]; then
    printf 'ADMIN_EMAILS=%s\n' "$ADMIN_EMAILS"
  fi
  if [[ -n "${QA_EMAIL:-}" ]]; then
    printf 'QA_EMAIL=%s\n' "$QA_EMAIL"
  fi
  if [[ -n "${QA_PASSWORD:-}" ]]; then
    printf 'QA_PASSWORD=%s\n' "$QA_PASSWORD"
  fi
} > .env.local

echo "==> Install complete (.env.local written)"
