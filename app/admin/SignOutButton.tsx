"use client";

import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";
import { toast } from "./components/Toasts";

export default function SignOutButton() {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();

    const { error } = await supabase.auth.signOut();
    if (error) {
      toast("Could not sign out. Check your connection and try again.", "error");
      return;
    }

    router.push("/admin/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="admin-signout-button"
    >
      Sign out
    </button>
  );
}
