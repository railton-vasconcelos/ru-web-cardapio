import { z } from 'zod';

const optionalUrl = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
  z.string().url().optional()
);

const optionalNonEmpty = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
  z.string().min(1).optional()
);

const envSchema = z.object({
  RU_MENU_URL: z
    .string()
    .url()
    .default(
      'https://ufc2012.ufc.br/restaurante/cardapio/1-restaurante-universitario-de-fortaleza'
    ),
  DATA_DIR: z.string().min(1).default('./data'),
  EVOLUTION_API_URL: optionalUrl,
  EVOLUTION_API_KEY: optionalNonEmpty,
  EVOLUTION_INSTANCE: optionalNonEmpty,
  WHATSAPP_CHANNEL_JID: optionalNonEmpty,
  WHATSAPP_GROUP_JID: z.string().min(1).default('120363415373960410@g.us'),
  WHATSAPP_GROUP_URL: optionalUrl,
  ADMIN_WHATSAPP_JID: optionalNonEmpty,
  TZ: z.string().default('America/Fortaleza'),
  DRY_RUN: z
    .string()
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  HTTP_ENABLED: z
    .string()
    .optional()
    .transform((v) => v !== 'false' && v !== '0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CORS_ORIGIN: z
    .string()
    .default('https://facilita.dev,https://www.facilita.dev,http://localhost:5173'),
  REFRESH_COOLDOWN_MS: z.coerce.number().int().min(0).default(120_000),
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
