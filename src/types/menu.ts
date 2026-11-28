import { z } from 'zod';

export const WeekdaySchema = z.enum(['segunda', 'terca', 'quarta', 'quinta', 'sexta']);
export type Weekday = z.infer<typeof WeekdaySchema>;

export const MealItemsSchema = z.object({
  principal: z.array(z.string()).default([]),
  vegetariano: z.array(z.string()).default([]),
  acompanhamentos: z.array(z.string()).default([]),
  guarnicao: z.array(z.string()).optional(),
  salada: z.array(z.string()).optional(),
  sobremesa: z.array(z.string()).optional(),
  suco: z.array(z.string()).optional(),
});
export type MealItems = z.infer<typeof MealItemsSchema>;

export const DesjejumInfoSchema = z.object({
  exclusivoResidencia: z.literal(true),
  bebidas: z.array(z.string()).default([]),
  paes: z.array(z.string()).default([]),
  frutas: z.array(z.string()).default([]),
  especial: z.array(z.string()).default([]),
  itens: z.array(z.string()).default([]),
});
export type DesjejumInfo = z.infer<typeof DesjejumInfoSchema>;

export const DayMenuSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weekday: WeekdaySchema,
  status: z.enum(['disponivel', 'sem_funcionamento']),
  motivoIndisponibilidade: z.string().optional(),
  desjejum: DesjejumInfoSchema.optional(),
  almoco: MealItemsSchema.optional(),
  jantar: MealItemsSchema.optional(),
});
export type DayMenu = z.infer<typeof DayMenuSchema>;

export const WeeklyMenuSchema = z.object({
  weekId: z.string().min(1),
  campusGroup: z.literal('fortaleza'),
  sourceUrl: z.string().url(),
  fetchedAt: z.string(),
  stale: z.boolean().optional(),
  days: z.array(DayMenuSchema),
});
export type WeeklyMenu = z.infer<typeof WeeklyMenuSchema>;
