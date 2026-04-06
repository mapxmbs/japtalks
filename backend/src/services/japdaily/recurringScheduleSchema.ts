import { z } from 'zod';

/** 0 = domingo … 6 = sábado (Date.getDay). */
export const RecurringScheduleSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('DAILY') }),
  z.object({
    kind: z.literal('WEEKLY'),
    weekdays: z.array(z.number().int().min(0).max(6)).min(1),
  }),
  z.object({
    kind: z.literal('MONTHLY_ONCE'),
    dayOfMonth: z.number().int().min(1).max(31),
  }),
  z.object({
    kind: z.literal('MONTHLY_DATES'),
    daysOfMonth: z.array(z.number().int().min(1).max(31)).min(1),
  }),
  z.object({
    kind: z.literal('YEARLY_DATES'),
    dates: z
      .array(
        z.object({
          month: z.number().int().min(1).max(12),
          day: z.number().int().min(1).max(31),
        }),
      )
      .min(1),
  }),
]);

export type RecurringSchedule = z.infer<typeof RecurringScheduleSchema>;

const TZ = 'America/Sao_Paulo';

/** Partes da data civil em São Paulo + weekday 0–6 (domingo…sábado). */
export function getSaoPauloCalendarParts(d: Date): { y: number; m: number; day: number; weekday: number } {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = f.formatToParts(d);
  const y = Number(parts.find((p) => p.type === 'year')?.value);
  const m = Number(parts.find((p) => p.type === 'month')?.value);
  const dayNum = Number(parts.find((p) => p.type === 'day')?.value);
  const ym = Number.isFinite(y) ? y : 1970;
  const mm = Number.isFinite(m) ? m : 1;
  const dd = Number.isFinite(dayNum) ? dayNum : 1;
  const noonSp = new Date(`${ym}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}T12:00:00-03:00`);
  return { y: ym, m: mm, day: dd, weekday: noonSp.getDay() };
}

export function parseRecurringSchedule(json: unknown): RecurringSchedule | null {
  const r = RecurringScheduleSchema.safeParse(json);
  return r.success ? r.data : null;
}

/** Se a data de referência (ex.: criação do card) satisfaz o agendamento no fuso de São Paulo. */
export function matchesSchedule(schedule: RecurringSchedule, referenceDate: Date): boolean {
  const { m, day, weekday } = getSaoPauloCalendarParts(referenceDate);

  switch (schedule.kind) {
    case 'DAILY':
      return true;
    case 'WEEKLY':
      return schedule.weekdays.includes(weekday);
    case 'MONTHLY_ONCE':
      return day === schedule.dayOfMonth;
    case 'MONTHLY_DATES':
      return schedule.daysOfMonth.includes(day);
    case 'YEARLY_DATES':
      return schedule.dates.some((d) => d.month === m && d.day === day);
    default:
      return false;
  }
}
