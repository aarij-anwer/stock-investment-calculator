interface Props<T extends string> {
  legend: string;
  name: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** A row of options where one is picked. */
export function Choices<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  className,
}: Props<T>) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className={`mt-1.5 grid gap-1 rounded-xl border border-line bg-page p-1 ${className}`}>
        {options.map((option) => (
          <label
            key={option}
            className="cursor-pointer rounded-lg px-3 py-2.5 text-center text-sm font-medium text-soft transition hover:text-ink has-checked:bg-tint has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={option === value}
              onChange={() => onChange(option)}
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
