import Link from "next/link";
import { getCustomer } from "@/lib/customer";
import { signOutCustomer } from "@/app/login/actions";
import { customerLoginEnabled } from "@/lib/features";

export async function AccountMenu() {
  if (!customerLoginEnabled) {
    return (
      <Link href="/orders" className="text-sm font-medium text-stone-700 hover:text-leaf-800">
        My orders
      </Link>
    );
  }
  const customer = await getCustomer();
  if (!customer) {
    return (
      <Link href="/login" className="text-sm font-medium text-stone-700 hover:text-leaf-800">
        Sign in
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-4 text-sm">
      <Link href="/orders" className="font-medium text-stone-700 hover:text-leaf-800">My orders</Link>
      <form action={signOutCustomer} className="hidden sm:block">
        <button type="submit" className="text-stone-500 hover:text-stone-800" title={`Signed in as +91 ${customer.phone}`}>
          Sign out
        </button>
      </form>
    </div>
  );
}
