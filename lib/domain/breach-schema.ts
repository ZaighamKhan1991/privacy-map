import { z } from 'zod';

const text = z
  .string()
  .min(1)
  .max(300)
  .refine((s) => !/[\x00-\x1f<>]/.test(s));
const domain = z
  .string()
  .max(253)
  .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*$/);
export const BreachSchema = z
  .object({
    name: text,
    title: text,
    domain,
    breachDate: z.iso.date(),
    dataClasses: z.array(text).max(100),
    isVerified: z.boolean(),
  })
  .strict();
export type Breach = z.infer<typeof BreachSchema>;
export const BreachSnapshotSchema = z
  .object({
    retrievedAt: z.iso.date(),
    breaches: z.array(BreachSchema).min(1).max(10000),
  })
  .strict()
  .refine(
    (s) => new Set(s.breaches.map((b) => b.name)).size === s.breaches.length,
    'Duplicate breach names.',
  );
export type BreachSnapshot = z.infer<typeof BreachSnapshotSchema>;
const RawBreachSchema = z.object({
  Name: text,
  Title: text,
  Domain: z.string(),
  BreachDate: z.iso.date(),
  DataClasses: z.array(text),
  IsVerified: z.boolean(),
  IsRetired: z.boolean(),
  IsSpamList: z.boolean(),
  IsFabricated: z.boolean(),
  IsMalware: z.boolean().optional(),
  IsStealerLog: z.boolean().optional(),
});
export function trimBreaches(raw: unknown): Breach[] {
  return z
    .array(RawBreachSchema)
    .max(10000)
    .parse(raw)
    .filter(
      (b) =>
        !b.IsRetired &&
        !b.IsSpamList &&
        !b.IsFabricated &&
        b.Domain.trim() &&
        !b.IsMalware &&
        !b.IsStealerLog,
    )
    .map((b) =>
      BreachSchema.parse({
        name: b.Name,
        title: b.Title,
        domain: b.Domain.trim().toLowerCase(),
        breachDate: b.BreachDate,
        dataClasses: [...new Set(b.DataClasses)].sort(),
        isVerified: b.IsVerified,
      }),
    )
    .sort((a, b) => a.domain.localeCompare(b.domain, 'en') || a.name.localeCompare(b.name, 'en'));
}
