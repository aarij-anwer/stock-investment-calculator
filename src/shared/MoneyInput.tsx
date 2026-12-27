import { useLayoutEffect, useRef, useState } from "react";
import { formatTyping, inputAmount, parseMoney } from "./money";

interface Props {
  id: string;
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  describedBy?: string;
  className?: string;
}

/** A dollar field that adds commas as you type. */
export function MoneyInput({ id, value, onChange, placeholder, describedBy, className }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);

  // Adding or removing a comma shifts the text, so put the caret back where it was.
  useLayoutEffect(() => {
    if (caret.current === null) return;
    input.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });

  return (
    <div
      onClick={() => input.current?.focus()}
      className={`well flex cursor-text items-center gap-1.5 px-4 font-medium tabular-nums ${className ?? ""}`}
    >
      <span aria-hidden className="text-soft">
        $
      </span>
      <input
        ref={input}
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className="h-full w-full min-w-0 bg-transparent placeholder:text-soft/45 focus:outline-none"
        value={draft ?? (value === null ? "" : inputAmount(value))}
        placeholder={placeholder}
        aria-describedby={describedBy}
        onFocus={(e) => setDraft(e.target.value)}
        onChange={(e) => {
          const typed = e.target.value;
          const beforeCaret = typed.slice(0, e.target.selectionStart ?? typed.length);
          const text = formatTyping(typed);
          caret.current = formatTyping(beforeCaret).replace(/,/g, "").length;
          // Walk past the commas to find the same digit in the new text.
          for (let i = 0; i < caret.current && i < text.length; i++) {
            if (text[i] === ",") caret.current++;
          }
          setDraft(text);
          onChange(parseMoney(text));
        }}
        onBlur={() => setDraft(null)}
        enterKeyHint="done"
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
    </div>
  );
}
