import { LoginForm } from "@/components/admin/login-form";
import { LeafMark } from "@/components/logo";
import { cardClass } from "@/components/ui";

export default function AdminLoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className={`${cardClass} w-full max-w-sm p-8`}>
        <LeafMark className="h-10 w-10" />
        <h1 className="mt-4 font-display text-2xl font-semibold text-stone-900">MyFarm admin</h1>
        <p className="mb-6 mt-1 text-sm text-stone-600">Sign in to manage products and harvests.</p>
        <LoginForm />
      </div>
    </main>
  );
}
