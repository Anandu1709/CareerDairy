"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/ui/combobox";
import { MultiSelect } from "@/components/ui/multi-select";
import { EvidenceLinksEditor } from "@/components/ui/evidence-links-editor";

import { useProjects, useCategories, useSkills } from "@/hooks/use-metadata";
import {
  entryFormSchema,
  type EntryFormValues,
} from "./entry-form-schema";
import type { Entry } from "@/types";
import { cn } from "@/lib/utils";

interface EntryFormProps {
  defaultValues?: Partial<EntryFormValues>;
  onSubmit: (values: EntryFormValues) => Promise<void>;
  /** If provided shows a "Save and add another" button */
  showSaveAnother?: boolean;
  onSaveAnother?: (values: EntryFormValues) => Promise<void>;
  submitLabel?: string;
  isSubmitting?: boolean;
}

const TODAY = new Date().toISOString().slice(0, 10);

export function EntryForm({
  defaultValues,
  onSubmit,
  showSaveAnother = false,
  onSaveAnother,
  submitLabel = "Save entry",
  isSubmitting = false,
}: EntryFormProps) {
  const [expanded, setExpanded] = useState(
    // Auto-expand if editing (has existing data beyond title+date)
    !!(
      defaultValues?.description ||
      defaultValues?.project ||
      defaultValues?.category ||
      (defaultValues?.skills?.length ?? 0) > 0 ||
      defaultValues?.outcome ||
      (defaultValues?.evidence_links?.length ?? 0) > 0
    )
  );

  const { data: projects = [] } = useProjects();
  const { data: categories = [] } = useCategories();
  const { data: skills = [] } = useSkills();

  const projectOptions = projects.map((p) => p.name);
  const categoryOptions = categories.map((c) => c.name);
  const skillOptions = skills.map((s) => s.name);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<EntryFormValues>({
    resolver: zodResolver(entryFormSchema),
    defaultValues: {
      title: "",
      description: "",
      start_date: TODAY,
      end_date: "",
      project: "",
      category: "",
      skills: [],
      outcome: "",
      evidence_links: [],
      ...defaultValues,
    },
  });

  async function handleSave(values: EntryFormValues) {
    await onSubmit(clean(values));
  }

  async function handleSaveAnother(values: EntryFormValues) {
    if (!onSaveAnother) return;
    await onSaveAnother(clean(values));
    reset({ title: "", start_date: TODAY, end_date: "", description: "", project: values.project ?? "", category: values.category ?? "", skills: [], outcome: "", evidence_links: [] });
  }

  return (
    <form
      onSubmit={handleSubmit(handleSave)}
      className="space-y-5"
      noValidate
    >
      {/* ── Always visible: title + date ─────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2 space-y-1.5">
          <Label htmlFor="title">
            Title <span aria-hidden="true" className="text-destructive">*</span>
          </Label>
          <Input
            id="title"
            placeholder="What did you do / learn / achieve?"
            aria-required="true"
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "title-error" : undefined}
            {...register("title")}
          />
          {errors.title && (
            <p id="title-error" role="alert" className="text-xs text-destructive">
              {errors.title.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="start_date">
            Date <span aria-hidden="true" className="text-destructive">*</span>
          </Label>
          <Input
            id="start_date"
            type="date"
            aria-required="true"
            aria-invalid={!!errors.start_date}
            {...register("start_date")}
          />
          {errors.start_date && (
            <p role="alert" className="text-xs text-destructive">
              {errors.start_date.message}
            </p>
          )}
        </div>

        {/* Only shown when expanded */}
        {expanded && (
          <div className="space-y-1.5">
            <Label htmlFor="end_date">End date</Label>
            <Input
              id="end_date"
              type="date"
              aria-invalid={!!errors.end_date}
              aria-describedby={errors.end_date ? "end-date-error" : undefined}
              {...register("end_date")}
            />
            {errors.end_date && (
              <p id="end-date-error" role="alert" className="text-xs text-destructive">
                {errors.end_date.message}
              </p>
            )}
          </div>
        )}
      </div>

      {/* ── Expand / collapse toggle ──────────────────────────────── */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        aria-expanded={expanded}
      >
        {expanded ? (
          <>
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
            Hide details
          </>
        ) : (
          <>
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
            Add details
          </>
        )}
      </button>

      {/* ── Detailed fields ───────────────────────────────────────── */}
      {expanded && (
        <div className="space-y-5 border-t pt-5">
          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="What happened? What was the context?"
              rows={3}
              {...register("description")}
            />
          </div>

          {/* Project + Category */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="project">Project</Label>
              <Controller
                name="project"
                control={control}
                render={({ field }) => (
                  <Combobox
                    id="project"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    options={projectOptions}
                    placeholder="e.g. Project Apollo"
                  />
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="category">Category</Label>
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <Combobox
                    id="category"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    options={categoryOptions}
                    placeholder="e.g. Engineering"
                  />
                )}
              />
            </div>
          </div>

          {/* Skills */}
          <div className="space-y-1.5">
            <Label htmlFor="skills">Skills</Label>
            <Controller
              name="skills"
              control={control}
              render={({ field }) => (
                <MultiSelect
                  id="skills"
                  value={field.value}
                  onChange={field.onChange}
                  options={skillOptions}
                  placeholder="Type a skill and press Enter…"
                />
              )}
            />
            <p className="text-xs text-muted-foreground">
              Press Enter or comma to add each skill.
            </p>
          </div>

          {/* Outcome */}
          <div className="space-y-1.5">
            <Label htmlFor="outcome">Outcome</Label>
            <Textarea
              id="outcome"
              placeholder="What was the result or impact?"
              rows={2}
              {...register("outcome")}
            />
          </div>

          {/* Evidence links */}
          <div className="space-y-1.5">
            <Label>Evidence links</Label>
            <Controller
              name="evidence_links"
              control={control}
              render={({ field }) => (
                <EvidenceLinksEditor
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.evidence_links && (
              <p role="alert" className="text-xs text-destructive">
                {errors.evidence_links.message}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── Actions ───────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button type="submit" disabled={isSubmitting} className="gap-2">
          {isSubmitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          {submitLabel}
        </Button>

        {showSaveAnother && onSaveAnother && (
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={handleSubmit(handleSaveAnother)}
          >
            Save and add another
          </Button>
        )}
      </div>
    </form>
  );
}

/** Strip empty optional strings before sending to the API */
function clean(v: EntryFormValues): EntryFormValues {
  return {
    ...v,
    description: v.description || undefined,
    end_date: v.end_date || undefined,
    project: v.project || undefined,
    category: v.category || undefined,
    outcome: v.outcome || undefined,
    evidence_links: v.evidence_links.filter(
      (l) => l.label.trim() && l.url.trim()
    ),
  };
}
