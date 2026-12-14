import Link from "next/link";

export function LeafMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="16" cy="16" r="16" className="fill-leaf-700" />
      <path
        d="M22.5 8.5c-7.5 0-12 4.2-12 10.2 0 1.3.3 2.5.8 3.6 1.8-4 4.6-6.6 8.2-8.3-3 2.2-5.3 5.2-6.7 9 .9.4 1.9.6 3 .6 5.9 0 6.7-7.6 6.7-15.1z"
        className="fill-cream"
      />
    </svg>
  );
}

export function Logo({ href = "/", suffix }: { href?: string; suffix?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <LeafMark />
      <span className="font-display text-2xl font-semibold tracking-tight text-leaf-800">
        MyFarm
        {suffix && <span className="ml-2 font-sans text-sm font-medium text-stone-500">{suffix}</span>}
      </span>
    </Link>
  );
}
