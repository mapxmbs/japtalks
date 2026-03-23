export interface SlotDefinition {
  startTime: string;
  endTime: string;
  serviceType: 'fisioterapia' | 'relaxamento';
  location: 'DJALMA' | 'MATRIZ';
  durationMinutes: number;
}

export interface DaySchedule {
  dayOfWeek: number; // 0=Sunday … 1=Monday … 5=Friday
  slots: SlotDefinition[];
}

export const WELLNESS_SCHEDULE: DaySchedule[] = [
  {
    dayOfWeek: 1, // Segunda
    slots: [
      { startTime: '14:00', endTime: '15:00', serviceType: 'fisioterapia', location: 'DJALMA', durationMinutes: 60 },
      { startTime: '15:00', endTime: '16:00', serviceType: 'fisioterapia', location: 'DJALMA', durationMinutes: 60 },
      { startTime: '16:00', endTime: '17:00', serviceType: 'fisioterapia', location: 'DJALMA', durationMinutes: 60 },
    ],
  },
  {
    dayOfWeek: 3, // Quarta
    slots: [
      { startTime: '13:00', endTime: '13:30', serviceType: 'relaxamento', location: 'MATRIZ', durationMinutes: 30 },
      { startTime: '13:30', endTime: '14:00', serviceType: 'relaxamento', location: 'MATRIZ', durationMinutes: 30 },
      { startTime: '14:00', endTime: '14:30', serviceType: 'relaxamento', location: 'MATRIZ', durationMinutes: 30 },
      { startTime: '14:30', endTime: '15:00', serviceType: 'relaxamento', location: 'MATRIZ', durationMinutes: 30 },
      { startTime: '15:00', endTime: '15:30', serviceType: 'relaxamento', location: 'MATRIZ', durationMinutes: 30 },
      { startTime: '15:30', endTime: '16:00', serviceType: 'relaxamento', location: 'MATRIZ', durationMinutes: 30 },
      { startTime: '16:00', endTime: '16:30', serviceType: 'relaxamento', location: 'MATRIZ', durationMinutes: 30 },
      { startTime: '16:30', endTime: '17:00', serviceType: 'relaxamento', location: 'MATRIZ', durationMinutes: 30 },
    ],
  },
  {
    dayOfWeek: 5, // Sexta
    slots: [
      { startTime: '14:00', endTime: '14:30', serviceType: 'relaxamento', location: 'DJALMA', durationMinutes: 30 },
      { startTime: '14:30', endTime: '15:00', serviceType: 'relaxamento', location: 'DJALMA', durationMinutes: 30 },
      { startTime: '15:00', endTime: '15:30', serviceType: 'relaxamento', location: 'DJALMA', durationMinutes: 30 },
      { startTime: '15:30', endTime: '16:00', serviceType: 'relaxamento', location: 'DJALMA', durationMinutes: 30 },
      { startTime: '16:00', endTime: '16:30', serviceType: 'relaxamento', location: 'DJALMA', durationMinutes: 30 },
      { startTime: '16:30', endTime: '17:00', serviceType: 'relaxamento', location: 'DJALMA', durationMinutes: 30 },
    ],
  },
];

/**
 * Retorna os slots configurados para um dia da semana (0-6).
 * Retorna array vazio se não houver agenda nesse dia.
 */
export function getSlotsForDayOfWeek(dayOfWeek: number): SlotDefinition[] {
  const day = WELLNESS_SCHEDULE.find((d) => d.dayOfWeek === dayOfWeek);
  return day?.slots ?? [];
}

/**
 * Calcula a data de início da semana ISO (segunda-feira) a partir de uma data qualquer.
 */
export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Gera as 5 datas da semana (seg-sex) a partir de uma data de início de semana.
 */
export function getWeekDates(weekStart: Date): Date[] {
  return Array.from({ length: 5 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
}
