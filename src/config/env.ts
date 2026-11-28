import { z } from 'zod';

const envSchema = z.object({
  RU_MENU_URL: z
    .string()
    .url()
    .default(
      'https://ufc2012.ufc.br/restaurante/cardapio/1-restaurante-universitario-de-fortaleza'
    ),
  DATA_DIR: z.string().min(1).default('./data'),
  EVOLUTION_API_URL: z.string().url().optional(),
  EVOLUTION_API_KEY: z.string().min(1).optional(),
  EVOLUTION_INSTANCE: z.string().min(1).optional(),
  WHATSAPP_CHANNEL_JID: z.string().min(1).optional(),
  ADMIN_WHATSAPP_JID: z.string().min(1).optional(),
  TZ: z.string().default('America/Fortaleza'),
  DRY_RUN: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function loadEnv(): EnvConfig {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
    process.exit(1);
  }
  return parsed.data;
}
