import { LoginForm } from "@/components/admin/login-form";

export default function AdminLoginPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold text-green-800">MyFarm admin</h1>
      <p className="mb-6 mt-1 text-sm text-zinc-600">Sign in to manage products and harvests.</p>
      <LoginForm />
    </main>
  );
}
