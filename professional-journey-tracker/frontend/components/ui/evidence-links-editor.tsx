"use client";

/**
 * EvidenceLinksEditor — manage up to 10 evidence links.
 * Each link has a label and an https:// URL.
 */
import { Plus, Trash2, Link as LinkIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { EvidenceLink } from "@/types";

interface EvidenceLinksEditorProps {
  value: EvidenceLink[];
  onChange: (links: EvidenceLink[]) => void;
  disabled?: boolean;
}

const MAX_LINKS = 10;

export function EvidenceLinksEditor({
  value,
  onChange,
  disabled,
}: EvidenceLinksEditorProps) {
  function update(index: number, field: keyof EvidenceLink, val: string) {
    const updated = value.map((lnk, i) =>
      i === index ? { ...lnk, [field]: val } : lnk
    );
    onChange(updated);
  }

  function add() {
    if (value.length >= MAX_LINKS) return;
    onChange([...value, { label: "", url: "https://" }]);
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-2">
      {value.map((lnk, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input
              placeholder="Label (e.g. PR #42)"
              value={lnk.label}
              onChange={(e) => update(i, "label", e.target.value)}
              disabled={disabled}
              aria-label={`Evidence link ${i + 1} label`}
            />
            <div className="relative">
              <LinkIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="https://..."
                value={lnk.url}
                onChange={(e) => update(i, "url", e.target.value)}
                disabled={disabled}
                className="pl-7"
                aria-label={`Evidence link ${i + 1} URL`}
              />
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => remove(i)}
            disabled={disabled}
            aria-label={`Remove evidence link ${i + 1}`}
            className="mt-0.5 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}

      {value.length < MAX_LINKS && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={add}
          disabled={disabled}
          className="gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          Add evidence link
        </Button>
      )}

      {value.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {value.length}/{MAX_LINKS} links · URLs must start with https://
        </p>
      )}
    </div>
  );
}
