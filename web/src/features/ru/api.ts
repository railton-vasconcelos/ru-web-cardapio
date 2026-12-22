import {
  DEFAULT_UFC_SOURCE_URL,
  getClientPeriodStatus,
  getFortalezaTodayIso,
} from './lib/ruSchedule';
import type { RuRefreshApiResponse, RuWeekApiResponse } from './types';

const CACHE_STORAGE_KEY = 'facilita-ru-menu-cache-v1';

interface CachedPayload {
  cachedAt: string;
  data: RuWeekApiResponse;
}

export interface LoadMenuResult {
  data: RuWeekApiResponse;
  fromCache: boolean;
  cachedAt: string | null;
  networkError: string | null;
}

function getApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? '';
  return raw.replace(/\/$/, '');
}

export function readCachedMenu(): CachedPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPayload;
    if (!parsed || typeof parsed !== 'object' || !parsed.data) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedMenu(data: RuWeekApiResponse): string {
  const cachedAt = new Date().toISOString();
  if (typeof window !== 'undefined') {
    try {
      const payload: CachedPayload = { cachedAt, data };
      window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignora quota/modo privado
    }
  }
  return cachedAt;
}

function buildOfflineFallback(): RuWeekApiResponse {
  const today = getFortalezaTodayIso();
  const fallbackGroupUrl =
    (import.meta.env.VITE_WHATSAPP_GROUP_URL as string | undefined)?.trim() || null;
  return {
    today,
    periodStatus: getClientPeriodStatus(today.isoDate),
    menu: null,
    whatsappGroupUrl: fallbackGroupUrl,
    sourceUrl: DEFAULT_UFC_SOURCE_URL,
  };
}

export async function fetchWeeklyMenu(): Promise<LoadMenuResult> {
  const endpoint = `${getApiBaseUrl()}/api/menu/week`;

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Servidor respondeu com HTTP ${response.status}`);
    }

    const data = (await response.json()) as RuWeekApiResponse;
    const cachedAt = writeCachedMenu(data);
    return {
      data,
      fromCache: false,
      cachedAt,
      networkError: null,
    };
  } catch (error) {
    const cached = readCachedMenu();
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Não foi possível conectar ao servidor do cardápio.';

    if (cached) {
      const today = getFortalezaTodayIso();
      return {
        data: {
          ...cached.data,
          today,
          periodStatus: getClientPeriodStatus(today.isoDate),
        },
        fromCache: true,
        cachedAt: cached.cachedAt,
        networkError: message,
      };
    }

    return {
      data: buildOfflineFallback(),
      fromCache: true,
      cachedAt: null,
      networkError: message,
    };
  }
}

export async function triggerMenuRefresh(): Promise<RuRefreshApiResponse> {
  const endpoint = `${getApiBaseUrl()}/api/menu/refresh`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Falha ao atualizar (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as RuRefreshApiResponse;
  writeCachedMenu(data);
  return data;
}
