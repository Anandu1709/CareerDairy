"use client";

/**
 * Combobox — free-text input with dropdown suggestions.
 * Used for project, category and skills autocomplete.
 */
import { useState, useRef, useId } from "react";
import { cn } from "@/lib/utils";
import { ChevronDown, X } from "lucide-react";

interface ComboboxProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  className?: string;
  id?: string;
  disabled?: boolean;
}

export function Combobox({
  value,
  onChange,
  options,
  placeholder = "Type or select…",
  className,
  id,
  disabled,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [inputVal, setInputVal] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const filtered = options.filter(
    (o) =>
      o.toLowerCase().includes(inputVal.toLowerCase()) && o !== inputVal
  );

  function handleInput(v: string) {
    setInputVal(v);
    onChange(v);
    setOpen(v.length > 0 && filtered.length > 0);
  }

  function handleSelect(opt: string) {
    setInputVal(opt);
    onChange(opt);
    setOpen(false);
    inputRef.current?.focus();
  }

  function handleClear() {
    setInputVal("");
    onChange("");
    inputRef.current?.focus();
  }

  return (
    <div className={cn("relative", className)}>
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          id={id}
          value={inputVal}
          onChange={(e) => handleInput(e.target.value)}
          onFocus={() => filtered.length > 0 && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={placeholder}
          disabled={disabled}
          aria-autocomplete="list"
          aria-controls={open ? listId : undefined}
          aria-expanded={open}
          className={cn(
            "flex h-8 w-full rounded-lg border border-input bg-background px-3 py-1 pr-14 text-sm",
            "placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring",
            "disabled:cursor-not-allowed disabled:opacity-50"
          )}
        />
        <div className="absolute right-2 flex items-center gap-0.5">
          {inputVal && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear"
              className="p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
          />
        </div>
      </div>

      {open && filtered.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-50 mt-1 max-h-48 w-full overflow-auto rounded-lg border bg-popover shadow-md text-sm"
        >
          {filtered.map((opt) => (
            <li
              key={opt}
              role="option"
              aria-selected={opt === value}
              onMouseDown={() => handleSelect(opt)}
              className="cursor-pointer px-3 py-1.5 hover:bg-accent hover:text-accent-foreground"
            >
              {opt}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
