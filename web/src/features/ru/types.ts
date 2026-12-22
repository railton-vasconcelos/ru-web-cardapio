export type Weekday = 'segunda' | 'terca' | 'quarta' | 'quinta' | 'sexta';

export type RuOperatingMode = 'normal' | 'closed_recess' | 'vacation_special';

export interface RuPeriodStatus {
  mode: RuOperatingMode;
  recessNotice?: string;
  campusSubtitle?: string;
  vacationFooterLines?: string[];
}

export interface MealItems {
  principal: string[];
  vegetariano: string[];
  acompanhamentos: string[];
  guarnicao?: string[];
  salada?: string[];
  sobremesa?: string[];
  suco?: string[];
}

export interface DesjejumInfo {
  exclusivoResidencia: true;
  bebidas: string[];
  paes: string[];
  frutas: string[];
  especial: string[];
  itens: string[];
}

export interface DayMenu {
  date: string;
  weekday: Weekday;
  status: 'disponivel' | 'sem_funcionamento';
  motivoIndisponibilidade?: string;
  desjejum?: DesjejumInfo;
  almoco?: MealItems;
  jantar?: MealItems;
}

export interface WeeklyMenu {
  weekId: string;
  campusGroup: 'fortaleza';
  sourceUrl: string;
  fetchedAt: string;
  stale?: boolean;
  days: DayMenu[];
}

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

export interface RuRefreshApiResponse extends RuWeekApiResponse {
  refreshed: boolean;
  reason: 'synced' | 'cooldown' | 'closed_recess' | 'sync_failed';
  retryAfterSeconds?: number;
}
