export default function Footer() {
  return (
    <footer className="mx-auto max-w-5xl px-6 pb-8">
      <div className="flex flex-col gap-3 border-t border-neutral-200 dark:border-neutral-700 pt-6 text-sm text-neutral-600 dark:text-neutral-400 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        <p>
          For information only. This is not financial advice. Prices and
          exchange rates may be delayed.
        </p>
        <a
          href="https://rrsptopup.pages.dev/"
          className="shrink-0 font-medium text-blue-600 dark:text-blue-400 hover:underline"
        >
          RRSP Refund Calculator →
        </a>
      </div>
    </footer>
  );
}
