import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="mb-6">
      <Link href="/" className="text-3xl font-bold text-green-800">MyFarm</Link>
      <p className="mt-1 text-zinc-600">
        Organic produce from our farm. Pre-book now, delivered fresh in 10 to 15 days.
      </p>
    </header>
  );
}
