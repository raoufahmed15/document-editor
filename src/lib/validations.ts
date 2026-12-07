import { z } from "zod";

export const documentCreateSchema = z.object({
  title: z.string().trim().min(1).max(200).default("Untitled Document"),
  content: z.record(z.string(), z.unknown()).optional(),
});

export const documentPatchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z.record(z.string(), z.unknown()).optional(),
}).refine((value) => value.title !== undefined || value.content !== undefined, {
  message: "Provide a title or content",
});

export const shareCreateSchema = z.object({
  email: z.string().trim().email().max(254),
  permission: z.enum(["viewer", "editor"]),
});

export const sharePatchSchema = z.object({
  permission: z.enum(["viewer", "editor"]),
});
