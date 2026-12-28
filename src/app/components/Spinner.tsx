export default function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-4 w-4 align-middle rounded-full border-2 border-neutral-300 border-t-blue-600 dark:border-neutral-600 dark:border-t-blue-400 animate-spin motion-reduce:animate-none"
    />
  );
}
