import { z } from "zod";

/** Search params for a shared spell deck. Old links used these on `/`. */
export const workshopSearchSchema = z.object({
  s: z.string().optional(),
  size: z.string().optional(),
  font: z.string().optional(),
  face: z.string().optional(),
  color: z.string().optional(),
  long: z.string().optional(),
  backs: z.string().optional(),
});

export type WorkshopSearch = z.infer<typeof workshopSearchSchema>;

export function hasWorkshopSearch(search: WorkshopSearch): boolean {
  return Object.values(search).some((value) => typeof value === "string" && value.length > 0);
}
