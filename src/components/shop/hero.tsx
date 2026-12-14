const STEPS = [
  { n: "1", title: "Pre-book", text: "Choose what you want from the next harvest." },
  { n: "2", title: "We harvest", text: "Picked fresh only for the orders we receive." },
  { n: "3", title: "Delivered", text: "At your door in 10 to 15 days. Pay online or on delivery." },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-leaf-800 px-6 py-10 text-cream sm:px-10 sm:py-14">
      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-leaf-600/40" aria-hidden />
      <div className="relative max-w-2xl">
        <p className="mb-3 inline-flex rounded-full bg-cream/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-leaf-100">
          Fresh from our farm
        </p>
        <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">
          Organic produce, harvested just for you.
        </h1>
        <p className="mt-4 text-lg text-leaf-100">
          Pre-book from our upcoming harvests. We pick only what&apos;s ordered, so nothing goes to waste and
          everything reaches you fresh.
        </p>
      </div>
      <ol className="relative mt-10 grid gap-4 sm:grid-cols-3">
        {STEPS.map((s) => (
          <li key={s.n} className="rounded-2xl bg-cream/10 p-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-harvest font-semibold text-leaf-900">
              {s.n}
            </span>
            <p className="mt-3 font-semibold">{s.title}</p>
            <p className="mt-1 text-sm text-leaf-100">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
