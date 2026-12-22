import { useCallback, useEffect, useState } from 'react';
import { fetchWeeklyMenu, readCachedMenu, triggerMenuRefresh } from '../api';
import { buildPreviewMenuResponse, getPreviewModeFromUrl } from '../lib/previewData';
import { getDefaultWeekday } from '../lib/ruSchedule';
import type { RuWeekApiResponse, Weekday } from '../types';

export interface WeeklyMenuState {
  data: RuWeekApiResponse | null;
  selectedDay: Weekday;
  setSelectedDay: (day: Weekday) => void;
  loading: boolean;
  refreshing: boolean;
  fromCache: boolean;
  cachedAt: string | null;
  isOffline: boolean;
  error: string | null;
  feedback: string | null;
  refresh: () => Promise<void>;
}

export function useWeeklyMenu(): WeeklyMenuState {
  const previewMode = getPreviewModeFromUrl();
  const previewData = previewMode ? buildPreviewMenuResponse(previewMode) : null;
  const initialCache = previewData ? null : readCachedMenu();
  const [data, setData] = useState<RuWeekApiResponse | null>(previewData ?? initialCache?.data ?? null);
  const [selectedDay, setSelectedDay] = useState<Weekday>(() => {
    const seed = previewData ?? initialCache?.data;
    return seed?.menu ? getDefaultWeekday(seed.menu.days, seed.today.isoDate) : 'segunda';
  });
  const [loading, setLoading] = useState<boolean>(!previewData && !initialCache);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [fromCache, setFromCache] = useState<boolean>(Boolean(initialCache));
  const [cachedAt, setCachedAt] = useState<string | null>(initialCache?.cachedAt ?? null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (previewMode) return;
    let active = true;
    fetchWeeklyMenu().then((result) => {
      if (!active) return;
      setData(result.data);
      setFromCache(result.fromCache);
      setCachedAt(result.cachedAt);
      setError(result.networkError && !result.data.menu ? result.networkError : null);
      if (result.data.menu) {
        setSelectedDay(getDefaultWeekday(result.data.menu.days, result.data.today.isoDate));
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const refresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    setError(null);
    setFeedback(null);

    try {
      const result = await triggerMenuRefresh();
      setData(result);
      setFromCache(false);
      setCachedAt(new Date().toISOString());

      if (result.reason === 'synced') {
        setFeedback('Cardápio sincronizado com o portal da UFC.');
      } else if (result.reason === 'cooldown') {
        const secs = result.retryAfterSeconds ?? 60;
        setFeedback(`Cardápio já atualizado recentemente. Tente de novo em ${secs}s.`);
      } else if (result.reason === 'closed_recess') {
        setFeedback('RU em recesso de 21/12 a 03/01. Sem novas publicações até 04/01.');
      } else {
        setFeedback('Portal da UFC instável no momento. Mantendo o último cardápio salvo.');
      }
    } catch {
      const fallback = await fetchWeeklyMenu();
      setData(fallback.data);
      setFromCache(fallback.fromCache);
      setCachedAt(fallback.cachedAt);
      setFeedback(
        fallback.fromCache
          ? 'Sem conexão com o servidor. Exibindo último cardápio salvo.'
          : 'Cardápio recarregado.'
      );
    } finally {
      setRefreshing(false);
    }
  }, [refreshing]);

  return {
    data,
    selectedDay,
    setSelectedDay,
    loading,
    refreshing,
    fromCache,
    cachedAt,
    isOffline,
    error,
    feedback,
    refresh,
  };
}
