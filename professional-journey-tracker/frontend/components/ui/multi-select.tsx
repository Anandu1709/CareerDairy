"use client";

/**
 * MultiSelect — tag-style input for skills.
 * User can type a skill and press Enter/comma to add it,
 * or click existing options from the dropdown.
 */
import { useState, useRef, useId, KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface MultiSelectProps {
  value: string[];
  onChange: (values: string[]) => void;
  options: string[];
  placeholder?: string;
  className?: string;
  id?: string;
  disabled?: boolean;
}

export function MultiSelect({
  value,
  onChange,
  options,
  placeholder = "Add skills…",
  className,
  id,
  disabled,
}: MultiSelectProps) {
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const lowerValues = value.map((v) => v.toLowerCase());
  const filtered = options.filter(
    (o) =>
      o.toLowerCase().includes(input.toLowerCase()) &&
      !lowerValues.includes(o.toLowerCase())
  );

  function add(skill: string) {
    const trimmed = skill.trim();
    if (!trimmed) return;
    if (lowerValues.includes(trimmed.toLowerCase())) return;
    onChange([...value, trimmed]);
    setInput("");
    setOpen(false);
  }

  function remove(skill: string) {
    onChange(value.filter((v) => v !== skill));
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (["Enter", ",", "Tab"].includes(e.key) && input.trim()) {
      e.preventDefault();
      add(input);
    }
    if (e.key === "Backspace" && !input && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div
      className={cn(
        "flex min-h-8 flex-wrap items-center gap-1 rounded-lg border border-input bg-background px-2 py-1",
        "focus-within:ring-2 focus-within:ring-ring",
        disabled && "cursor-not-allowed opacity-50",
        className
      )}
      onClick={() => inputRef.current?.focus()}
    >
      {value.map((skill) => (
        <Badge key={skill} variant="secondary" className="gap-1 pr-1 text-xs">
          {skill}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              remove(skill);
            }}
            aria-label={`Remove ${skill}`}
            disabled={disabled}
            className="ml-0.5 rounded-full hover:bg-muted-foreground/20"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}

      <div className="relative flex-1 min-w-[120px]">
        <input
          ref={inputRef}
          id={id}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setOpen(e.target.value.length > 0);
          }}
          onKeyDown={handleKey}
          onFocus={() => input.length > 0 && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={value.length === 0 ? placeholder : ""}
          disabled={disabled}
          aria-autocomplete="list"
          aria-controls={open ? listId : undefined}
          className="w-full border-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />

        {open && filtered.length > 0 && (
          <ul
            id={listId}
            role="listbox"
            className="absolute left-0 z-50 mt-1 max-h-40 w-48 overflow-auto rounded-lg border bg-popover shadow-md text-sm"
          >
            {filtered.map((opt) => (
              <li
                key={opt}
                role="option"
                aria-selected={false}
                onMouseDown={() => add(opt)}
                className="cursor-pointer px-3 py-1.5 hover:bg-accent"
              >
                {opt}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
