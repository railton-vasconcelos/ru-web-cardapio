export type RuOperatingMode = 'normal' | 'closed_recess' | 'vacation_special';

export interface RuPeriodStatus {
  mode: RuOperatingMode;
  recessNotice?: string;
  campusSubtitle?: string;
  vacationFooterLines?: string[];
}

const RECESS_START = '2026-12-21';
const RECESS_END = '2027-01-03';
const VACATION_START = '2027-01-04';
const VACATION_END = '2027-02-28';

/**
 * Returns the special operating regime for the 2026/2027 academic break.
 * Dates outside [2026-12-21 .. 2027-02-28] return 'normal'.
 */
export function getRuPeriodStatus(isoDate: string): RuPeriodStatus {
  if (isoDate >= RECESS_START && isoDate <= RECESS_END) {
    return {
      mode: 'closed_recess',
      recessNotice:
        'Restaurantes fechados em recesso de 21/12 a 03/01. Reabertura em 04/01 em regime especial de férias.',
    };
  }

  if (isoDate >= VACATION_START && isoDate <= VACATION_END) {
    return {
      mode: 'vacation_special',
      campusSubtitle: 'Pici I • Benfica • Porangabuçu • Labomar (Pici II fechado até 28/02)',
      vacationFooterLines: [
        '🏖️ *Regime Especial de Férias (04/01 a 28/02):*',
        '• *Abertos:* Pici I, Benfica, Porangabuçu e Labomar (Pici II reabre em 01/03).',
        '• *Jantar (Pici I e Benfica):* horário diferenciado das 17:00 às 19:00.',
        '• *Público:* atendimento exclusivo para residentes universitários, auxílios (moradia, residente, ingressante, concludente), isenções (parcial, total e PROINTER), servidores, terceirizados e participantes de atividades acadêmicas/administrativas/esportivas (com declaração).',
        '• *Demais estudantes (não vulneráveis):* acesso por tickets (R$ 3,00).',
      ],
    };
  }

  return { mode: 'normal' };
}
