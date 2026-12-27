import { SITES, type SiteId } from "./sites";

/** Switches between the sister calculators. */
export function SiteHeader({ current }: { current: SiteId }) {
  return (
    <nav aria-label="Calculators" className="mb-5 flex sm:mb-8">
      <ul className="flex gap-1 rounded-full border border-line bg-slip p-1 text-sm font-medium">
        {(Object.keys(SITES) as SiteId[]).map((id) => (
          <li key={id}>
            <a
              href={id === current ? "/" : SITES[id].url}
              aria-current={id === current ? "page" : undefined}
              className={`block rounded-full px-4 py-2 transition ${
                id === current ? "bg-tint text-ink" : "text-soft hover:text-ink"
              }`}
            >
              {SITES[id].name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
