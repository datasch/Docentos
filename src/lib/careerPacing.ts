/**
 * Cálculo de fecha meta, ritmo semanal y semáforo de riesgo (GREEN / YELLOW / RED)
 * para rutas de carrera en DocentOS.
 */

export type CareerPacingStatus = 'AHEAD' | 'ON_TRACK' | 'BEHIND';
export type CareerRiskSignal = 'GREEN' | 'YELLOW' | 'RED';

export interface CareerPacingSummary {
  targetExamDate: string; // YYYY-MM-DD
  isCustomTargetDate: boolean;
  daysRemaining: number;
  expectedProgressPercent: number;
  actualProgressPercent: number;
  deltaPercent: number;
  pacingStatus: CareerPacingStatus;
  daysSinceLastActivity: number | null;
  riskSignal: CareerRiskSignal;
  riskReasons: string[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function formatIsoDateOnly(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidIsoDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && formatIsoDateOnly(parsed) === value;
}

export function computeCareerPacingAndRisk(params: {
  enrolledAt: Date | string | null;
  estimatedWeeks: number;
  actualProgressPercent: number;
  customTargetExamDate?: string | null;
  lastActivityAt?: Date | string | null;
  failedModuleCount?: number;
  repeatFailedModules?: number;
  now?: Date;
}): CareerPacingSummary {
  const now = params.now ?? new Date();
  const nowMs = now.getTime();
  const safeWeeks = Math.max(1, Math.floor(params.estimatedWeeks || 12));
  const actual = Math.max(0, Math.min(100, Math.round(params.actualProgressPercent || 0)));

  const enrolledDate = params.enrolledAt ? new Date(params.enrolledAt) : now;
  const startMs = Number.isNaN(enrolledDate.getTime()) ? nowMs : enrolledDate.getTime();

  const hasCustom =
    typeof params.customTargetExamDate === 'string' && isValidIsoDateOnly(params.customTargetExamDate);
  const targetDateObj = hasCustom
    ? new Date(`${params.customTargetExamDate}T23:59:59.000Z`)
    : new Date(startMs + safeWeeks * 7 * DAY_MS);

  const targetExamDate = hasCustom ? params.customTargetExamDate! : formatIsoDateOnly(targetDateObj);
  const targetMs = targetDateObj.getTime();

  const daysRemaining = Math.ceil((targetMs - nowMs) / DAY_MS);
  const totalWindowMs = Math.max(DAY_MS, targetMs - startMs);
  const elapsedMs = Math.max(0, Math.min(totalWindowMs, nowMs - startMs));
  const expectedProgressPercent =
    actual >= 100 ? 100 : Math.max(0, Math.min(100, Math.round((elapsedMs / totalWindowMs) * 100)));
  const deltaPercent = actual - expectedProgressPercent;

  let pacingStatus: CareerPacingStatus = 'ON_TRACK';
  if (actual >= 100 || deltaPercent >= 8) {
    pacingStatus = 'AHEAD';
  } else if (deltaPercent <= -15) {
    pacingStatus = 'BEHIND';
  }

  let daysSinceLastActivity: number | null = null;
  if (params.lastActivityAt) {
    const lastDate = new Date(params.lastActivityAt);
    if (!Number.isNaN(lastDate.getTime())) {
      daysSinceLastActivity = Math.max(0, Math.floor((nowMs - lastDate.getTime()) / DAY_MS));
    }
  } else if (params.enrolledAt) {
    daysSinceLastActivity = Math.max(0, Math.floor((nowMs - startMs) / DAY_MS));
  }

  const repeatFails = Math.max(0, params.repeatFailedModules ?? 0);
  const failedModules = Math.max(0, params.failedModuleCount ?? 0);
  const riskReasons: string[] = [];
  let riskSignal: CareerRiskSignal = 'GREEN';

  if (actual >= 100) {
    riskSignal = 'GREEN';
  } else {
    if (repeatFails > 0) {
      riskReasons.push(`${repeatFails} módulo(s) reprobado(s) 2+ veces`);
      riskSignal = 'RED';
    }
    if (daysSinceLastActivity !== null && daysSinceLastActivity >= 7) {
      riskReasons.push(`${daysSinceLastActivity} días sin actividad registrada`);
      riskSignal = 'RED';
    } else if (daysSinceLastActivity !== null && daysSinceLastActivity >= 3) {
      riskReasons.push(`${daysSinceLastActivity} días sin ingresar`);
      if (riskSignal === 'GREEN') riskSignal = 'YELLOW';
    }
    if (daysRemaining <= 0) {
      riskReasons.push('La fecha meta del examen ya venció');
      riskSignal = 'RED';
    } else if (deltaPercent <= -25) {
      riskReasons.push(`Atraso fuerte de ${Math.abs(deltaPercent)}% respecto a la meta`);
      riskSignal = 'RED';
    } else if (deltaPercent <= -15) {
      riskReasons.push(`Atraso de ${Math.abs(deltaPercent)}% respecto a la meta`);
      if (riskSignal === 'GREEN') riskSignal = 'YELLOW';
    }
    if (failedModules > 0 && repeatFails === 0) {
      riskReasons.push(`${failedModules} módulo(s) con examen pendiente de reforzar`);
      if (riskSignal === 'GREEN') riskSignal = 'YELLOW';
    }
  }

  return {
    targetExamDate,
    isCustomTargetDate: hasCustom,
    daysRemaining,
    expectedProgressPercent,
    actualProgressPercent: actual,
    deltaPercent,
    pacingStatus,
    daysSinceLastActivity,
    riskSignal,
    riskReasons,
  };
}
