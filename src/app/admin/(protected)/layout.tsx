import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/admin/actions";

async function AdminGate({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/admin/login");

  return (
    <>
      <p className="mb-6 text-xs text-zinc-500">Signed in as {user.email}</p>
      {children}
    </>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <nav className="mb-2 flex items-center justify-between border-b border-zinc-200 pb-3">
        <Link href="/admin" className="text-xl font-bold text-green-800">MyFarm admin</Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/" className="text-zinc-600 hover:text-zinc-900">View shop</Link>
          <form action={signOut}>
            <button type="submit" className="text-zinc-600 hover:text-zinc-900">Sign out</button>
          </form>
        </div>
      </nav>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </div>
  );
}
