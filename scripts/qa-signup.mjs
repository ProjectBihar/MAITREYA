import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const email = "qa-bot@projectbihar.in";
const password = "QaBot!2026#pj";

const supabase = createClient(url, key);

const { data, error } = await supabase.auth.signUp({ email, password });

if (error) {
  console.log("SIGNUP_ERROR:", JSON.stringify(error));
  process.exit(1);
}

console.log("hasSession:", !!data.session);
console.log("confirmed:", data.user?.email_confirmed_at ?? "PENDING");
if (data.session) {
  console.log("ACCESS_TOKEN_PREFIX:", data.session.access_token.slice(0, 12));
}
