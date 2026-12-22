import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { EnvConfig } from '../config/env.js';
import { getRuPeriodStatus, type RuPeriodStatus } from '../config/vacationSchedule.js';
import type { EvolutionDispatcher } from '../dispatcher/evolutionClient.js';
import { getLocalDateParts } from '../scheduler/dateUtils.js';
import { syncWeeklyMenuJob } from '../scheduler/jobs.js';
import type { MenuStore } from '../storage/menuStore.js';
import type { DayMenu, WeeklyMenu } from '../types/menu.js';
import { WhatsAppInviteResolver } from './whatsappInvite.js';

export interface RuWeekApiResponse {
  today: {
    isoDate: string;
    dayOfWeek: number;
  };
  periodStatus: RuPeriodStatus;
  menu: WeeklyMenu | null;
  whatsappGroupUrl: string | null;
  sourceUrl: string;
}

export interface RuTodayApiResponse {
  today: {
    isoDate: string;
    dayOfWeek: number;
  };
  periodStatus: RuPeriodStatus;
  day: DayMenu | null;
  tomorrow: DayMenu | null;
  stale: boolean;
  fetchedAt: string | null;
  whatsappGroupUrl: string | null;
  sourceUrl: string;
}

export interface HttpServerDeps {
  env: EnvConfig;
  store: MenuStore;
  dispatcher: EvolutionDispatcher;
  inviteResolver?: WhatsAppInviteResolver;
  syncFn?: (now: Date) => Promise<WeeklyMenu | null>;
  nowFn?: () => Date;
}

function parseAllowedOrigins(raw: string): Set<string> {
  return new Set(
    raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  );
}

function applyCors(req: IncomingMessage, res: ServerResponse, allowedOrigins: Set<string>): void {
  const origin = req.headers.origin;
  if (!origin) return;

  if (allowedOrigins.has('*') || allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigins.has('*') ? '*' : origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
}

function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {}
): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(payload);
}

function sendError(res: ServerResponse, status: number, code: string, message: string): void {
  sendJson(res, status, { error: { code, message } }, { 'Cache-Control': 'no-store' });
}

export function createRuHttpServer(deps: HttpServerDeps): Server {
  const { env, store, dispatcher } = deps;
  const inviteResolver = deps.inviteResolver ?? new WhatsAppInviteResolver(env);
  const nowFn = deps.nowFn ?? (() => new Date());
  const syncFn =
    deps.syncFn ??
    ((now: Date) => syncWeeklyMenuJob(env, store, dispatcher, now, { quiet: true }));

  const allowedOrigins = parseAllowedOrigins(env.CORS_ORIGIN);

  let lastRefreshAt = 0;
  let inflightRefresh: Promise<WeeklyMenu | null> | null = null;

  async function buildWeekPayload(now: Date): Promise<RuWeekApiResponse> {
    const today = getLocalDateParts(now, env.TZ);
    const periodStatus = getRuPeriodStatus(today.isoDate);
    const [menu, whatsappGroupUrl] = await Promise.all([
      store.loadLatestMenu(),
      inviteResolver.getGroupInviteUrl(),
    ]);

    return {
      today,
      periodStatus,
      menu,
      whatsappGroupUrl,
      sourceUrl: env.RU_MENU_URL,
    };
  }

  return createServer(async (req, res) => {
    applyCors(req, res, allowedOrigins);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url ?? '/', 'http://localhost');
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    try {
      if (pathname === '/health') {
        if (req.method !== 'GET') {
          sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Use GET em /health.');
          return;
        }
        const now = nowFn();
        const { isoDate } = getLocalDateParts(now, env.TZ);
        const periodStatus = getRuPeriodStatus(isoDate);
        const menu = await store.loadLatestMenu().catch(() => null);

        sendJson(
          res,
          200,
          {
            ok: true,
            service: 'ru-web-cardapio',
            time: now.toISOString(),
            mode: periodStatus.mode,
            hasMenu: Boolean(menu),
            weekId: menu?.weekId ?? null,
            fetchedAt: menu?.fetchedAt ?? null,
          },
          { 'Cache-Control': 'no-store' }
        );
        return;
      }

      if (pathname === '/api/menu/week') {
        if (req.method !== 'GET') {
          sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Use GET em /api/menu/week.');
          return;
        }
        const payload = await buildWeekPayload(nowFn());
        sendJson(res, 200, payload, {
          'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
        });
        return;
      }

      if (pathname === '/api/menu/today') {
        if (req.method !== 'GET') {
          sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Use GET em /api/menu/today.');
          return;
        }
        const week = await buildWeekPayload(nowFn());
        const idx = week.menu?.days.findIndex((d) => d.date === week.today.isoDate) ?? -1;
        const todayPayload: RuTodayApiResponse = {
          today: week.today,
          periodStatus: week.periodStatus,
          day: idx >= 0 && week.menu ? week.menu.days[idx] : null,
          tomorrow: idx >= 0 && week.menu ? (week.menu.days[idx + 1] ?? null) : null,
          stale: Boolean(week.menu?.stale),
          fetchedAt: week.menu?.fetchedAt ?? null,
          whatsappGroupUrl: week.whatsappGroupUrl,
          sourceUrl: week.sourceUrl,
        };
        sendJson(res, 200, todayPayload, {
          'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
        });
        return;
      }

      if (pathname === '/api/menu/refresh') {
        if (req.method !== 'POST') {
          sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Use POST em /api/menu/refresh.');
          return;
        }

        const now = nowFn();
        const { isoDate } = getLocalDateParts(now, env.TZ);
        const periodStatus = getRuPeriodStatus(isoDate);

        if (periodStatus.mode === 'closed_recess') {
          const payload = await buildWeekPayload(now);
          sendJson(
            res,
            200,
            {
              refreshed: false,
              reason: 'closed_recess',
              ...payload,
            },
            { 'Cache-Control': 'no-store' }
          );
          return;
        }

        const nowMs = now.getTime();
        const elapsed = nowMs - lastRefreshAt;
        if (!inflightRefresh && lastRefreshAt > 0 && elapsed < env.REFRESH_COOLDOWN_MS) {
          const retryAfterSeconds = Math.max(
            1,
            Math.ceil((env.REFRESH_COOLDOWN_MS - elapsed) / 1000)
          );
          const payload = await buildWeekPayload(now);
          sendJson(
            res,
            200,
            {
              refreshed: false,
              reason: 'cooldown',
              retryAfterSeconds,
              ...payload,
            },
            { 'Cache-Control': 'no-store' }
          );
          return;
        }

        if (!inflightRefresh) {
          inflightRefresh = syncFn(now)
            .then((result) => {
              if (result) {
                lastRefreshAt = nowFn().getTime();
              }
              return result;
            })
            .finally(() => {
              inflightRefresh = null;
            });
        }

        const fresh = await inflightRefresh;
        const payload = await buildWeekPayload(nowFn());

        sendJson(
          res,
          200,
          {
            refreshed: Boolean(fresh),
            reason: fresh ? 'synced' : 'sync_failed',
            ...payload,
          },
          { 'Cache-Control': 'no-store' }
        );
        return;
      }

      sendError(res, 404, 'NOT_FOUND', 'Rota não encontrada.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`❌ [HTTP] ${req.method} ${pathname} falhou:`, msg);
      sendError(res, 500, 'INTERNAL_ERROR', 'Não foi possível carregar o cardápio agora.');
    }
  });
}
