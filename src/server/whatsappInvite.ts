import type { EnvConfig } from '../config/env.js';

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 horas
const FAILURE_RETRY_MS = 5 * 60 * 1000; // 5 minutos

function extractInviteUrl(payload: unknown): string | null {
  if (typeof payload === 'string') {
    const trimmed = payload.trim();
    if (!trimmed) return null;
    return trimmed.startsWith('https://chat.whatsapp.com/')
      ? trimmed
      : `https://chat.whatsapp.com/${trimmed}`;
  }

  if (!payload || typeof payload !== 'object') return null;

  const record = payload as Record<string, unknown>;
  const directUrl = record.inviteUrl ?? record.url;
  if (typeof directUrl === 'string' && directUrl.startsWith('https://chat.whatsapp.com/')) {
    return directUrl;
  }

  const code = record.inviteCode ?? record.code;
  if (typeof code === 'string' && code.trim().length > 0) {
    const clean = code.trim();
    return clean.startsWith('https://chat.whatsapp.com/')
      ? clean
      : `https://chat.whatsapp.com/${clean}`;
  }

  return null;
}

export class WhatsAppInviteResolver {
  private cachedUrl: string | null = null;
  private expiresAt = 0;
  private inflight: Promise<string | null> | null = null;

  constructor(
    private readonly env: Pick<
      EnvConfig,
      'EVOLUTION_API_URL' | 'EVOLUTION_API_KEY' | 'EVOLUTION_INSTANCE' | 'WHATSAPP_GROUP_JID' | 'WHATSAPP_GROUP_URL'
    >,
    private readonly fetchImpl: typeof fetch = fetch
  ) {}

  async getGroupInviteUrl(): Promise<string | null> {
    const now = Date.now();
    if (this.expiresAt > now) {
      return this.cachedUrl ?? this.env.WHATSAPP_GROUP_URL ?? null;
    }

    if (this.inflight) {
      return this.inflight;
    }

    this.inflight = this.resolveFresh().finally(() => {
      this.inflight = null;
    });

    return this.inflight;
  }

  private async resolveFresh(): Promise<string | null> {
    const { EVOLUTION_API_URL, EVOLUTION_API_KEY, EVOLUTION_INSTANCE, WHATSAPP_GROUP_JID, WHATSAPP_GROUP_URL } =
      this.env;

    if (!EVOLUTION_API_URL || !EVOLUTION_API_KEY || !EVOLUTION_INSTANCE || !WHATSAPP_GROUP_JID) {
      this.cachedUrl = WHATSAPP_GROUP_URL ?? null;
      this.expiresAt = Date.now() + CACHE_TTL_MS;
      return this.cachedUrl;
    }

    const baseUrl = EVOLUTION_API_URL.replace(/\/$/, '');
    const url = `${baseUrl}/group/inviteCode/${encodeURIComponent(EVOLUTION_INSTANCE)}?groupJid=${encodeURIComponent(WHATSAPP_GROUP_JID)}`;

    try {
      const response = await this.fetchImpl(url, {
        method: 'GET',
        headers: {
          apikey: EVOLUTION_API_KEY,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(8_000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: unknown = await response.json();
      const resolved = extractInviteUrl(data);
      if (resolved) {
        this.cachedUrl = resolved;
        this.expiresAt = Date.now() + CACHE_TTL_MS;
        return resolved;
      }

      throw new Error('Empty inviteCode payload');
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(`⚠️ [WhatsAppInvite] Falha ao consultar inviteCode na Evolution API: ${msg}`);
      // Mantém último link conhecido ou fallback de env, tentando novamente após 5 min
      this.expiresAt = Date.now() + FAILURE_RETRY_MS;
      return this.cachedUrl ?? WHATSAPP_GROUP_URL ?? null;
    }
  }
}
