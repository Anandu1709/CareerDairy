import { z } from "zod";

const httpsUrl = z
  .string()
  .trim()
  .refine((v) => v === "" || /^https:\/\/.+/.test(v), {
    message: "URL must start with https://",
  });

export const entryFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(200, "Title can be at most 200 characters"),
    description: z.string().trim().max(5000).optional(),
    start_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date is required"),
    end_date: z.string().optional(),
    project: z.string().trim().max(150).optional(),
    category: z.string().trim().max(100).optional(),
    skills: z.array(z.string().trim().min(1)).max(20),
    outcome: z.string().trim().max(5000).optional(),
    evidence_links: z
      .array(
        z.object({
          label: z.string().trim().min(1, "Label is required"),
          url: httpsUrl.refine((v) => v !== "", {
            message: "URL is required",
          }),
        })
      )
      .max(10, "At most 10 evidence links"),
  })
  .refine(
    (data) =>
      !data.end_date ||
      !data.start_date ||
      data.end_date >= data.start_date ||
      data.end_date === "",
    {
      message: "End date must be on or after start date",
      path: ["end_date"],
    }
  );

export type EntryFormValues = z.infer<typeof entryFormSchema>;
