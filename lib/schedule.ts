import { TrainingMode, GroupBreakdown, FighterStance } from './types';
import { ExperienceLevel } from '@/components/onboarding/experience-screen';
import { TrainingFrequency } from '@/components/onboarding/frequency-screen';
import { TrainingGoal } from '@/components/onboarding/goals-screen';
import { TrainingStyle } from '@/components/onboarding/training-style-screen';

// =============================================================================
// TYPES
// =============================================================================

export interface ScheduledSession {
  id: string;                     // deterministic: weekId-dayIdx-sessionIdx
  mode: TrainingMode;
  label: string;                  // "Guided Combos", "Defense Drill", etc.
  reason: string;                 // coach rationale
  targetGroup: keyof GroupBreakdown;
  estimatedDuration: string;      // "~2 min", "~3:30", "Flex"
  isOptional?: boolean;           // active recovery sessions on rest days
  isFullWorkout?: boolean;        // full workout day (combo+defense+tempo)
}

export interface ScheduleDay {
  dayIndex: number;               // 0=Mon .. 6=Sun
  dayLabel: string;               // "Mon", "Tue", etc.
  isRestDay: boolean;
  sessions: ScheduledSession[];
}

export interface WeeklySchedule {
  weekId: string;                 // "2026-W09"
  generatedAt: string;
  days: ScheduleDay[];            // always 7 entries
  inputHash: string;              // for cache invalidation
  totalSessions: number;
  trainingDays: number;
}

export interface ScheduleInput {
  experience: ExperienceLevel;
  frequency: TrainingFrequency;
  goal: TrainingGoal;
  style: TrainingStyle;
  currentRatings: GroupBreakdown;
  stance?: FighterStance;
}

// =============================================================================
// CONSTANTS
// =============================================================================

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const MODE_LABELS: Record<TrainingMode, string> = {
  combo: 'Guided Combos',
  tempo: 'Tempo Round',
  defense: 'Defense Drill',
  cardio: 'Cardio Session',
  sparring: 'AI Sparring',
};

export const MODE_DURATIONS: Record<TrainingMode, string> = {
  combo: '~3 min',
  tempo: '~3 min',
  defense: '~3 min',
  cardio: 'Flex',
  sparring: '~4 min',
};

// Frequency → { trainingDays, sessionsPerDay }
export const FREQUENCY_CONFIG: Record<TrainingFrequency, { days: number; sessionsPerDay: number }> = {
  '1_2': { days: 2, sessionsPerDay: 2 },
  '3_4': { days: 4, sessionsPerDay: 2 },
  '5_6': { days: 5, sessionsPerDay: 2 },
  daily: { days: 7, sessionsPerDay: 2 },
};

export const GOAL_WEIGHTS: Record<TrainingGoal, { offense: number; defense: number; conditioning: number }> = {
  offense:      { offense: 0.50, defense: 0.20, conditioning: 0.30 },
  defense:      { offense: 0.20, defense: 0.50, conditioning: 0.30 },
  conditioning: { offense: 0.20, defense: 0.20, conditioning: 0.60 },
  overall:      { offense: 0.34, defense: 0.33, conditioning: 0.33 },
};

// Which day indices to use per training-day count
export const DAY_PATTERNS: Record<number, number[]> = {
  2: [1, 4],                   // Tue, Fri
  3: [0, 2, 4],                // Mon, Wed, Fri
  4: [0, 1, 3, 5],             // Mon, Tue, Thu, Sat
  5: [0, 1, 2, 3, 5],          // Mon–Thu, Sat
  6: [0, 1, 2, 3, 4, 5],       // Mon–Sat
  7: [0, 1, 2, 3, 4, 5, 6],    // Every day
};

// =============================================================================
// WEEK ID
// =============================================================================

/** ISO week identifier, e.g., "2026-W09" */
export function getWeekId(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/** Get Monday of the current ISO week as an ISO string */
export function getMondayOfWeek(date: Date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

/** Get today's day index (0=Mon .. 6=Sun) */
export function getTodayIndex(date: Date = new Date()): number {
  const day = date.getDay();
  return day === 0 ? 6 : day - 1;
}

// =============================================================================
// INPUT HASH (for cache invalidation)
// =============================================================================

// Bump this when schedule logic changes to invalidate cached schedules
const SCHEDULE_VERSION = 8;

export function computeInputHash(input: ScheduleInput): string {
  // Only profile settings — rating changes no longer invalidate the cached
  // schedule mid-week.  Ratings still feed into generateWeeklySchedule() when
  // it actually runs (new week or profile change).
  return `v${SCHEDULE_VERSION}-${input.experience}-${input.frequency}-${input.goal}-${input.style}-${input.stance ?? 'none'}`;
}

// =============================================================================
// STANCE HELPERS
// =============================================================================

export function stanceLabel(stance?: FighterStance | null): string {
  switch (stance) {
    case 'orthodox': return 'Orthodox';
    case 'southpaw': return 'Southpaw';
    case 'switch': return 'Switch';
    default: return 'Exploring';
  }
}

export function stancePowerHand(stance?: FighterStance | null): string {
  switch (stance) {
    case 'orthodox': return 'right';
    case 'southpaw': return 'left';
    default: return 'rear';
  }
}

// =============================================================================
// SCHEDULE GENERATION
// =============================================================================

export function generateWeeklySchedule(input: ScheduleInput): WeeklySchedule {
  const weekId = getWeekId();
  const weekNumber = parseInt(weekId.split('-W')[1], 10);
  const config = FREQUENCY_CONFIG[input.frequency];
  const totalSessions = config.days * config.sessionsPerDay;

  // Step 1: Get available modes
  const availableModes = getAvailableModes(input.style, input.experience);

  // Step 2: Compute group weights with weakness + periodization adjustment
  const weights = computeAdjustedWeights(input.goal, input.currentRatings, weekNumber);

  // Step 3-4: Allocate sessions directly to modes
  const sessions = allocateModes(
    availableModes, totalSessions, weights, input.currentRatings,
    input.experience, input.frequency, input.stance,
  );

  // Step 5: Distribute across days (multiple sessions per training day)
  const days = distributeToDays(sessions, config.days, config.sessionsPerDay, weekId);

  // Step 6: Designate full workout days (last training day(s) of the week)
  const fullWorkoutCount = config.days >= 5 ? 2 : config.days >= 2 ? 1 : 0;
  designateFullWorkoutDays(days, fullWorkoutCount, weekId);

  // Step 7: Add active recovery cardio on rest days
  addActiveRecovery(days, weekId, config.days);

  // Count total required sessions (full workout days contribute 1, not 2)
  let adjustedTotal = 0;
  for (const day of days) {
    for (const s of day.sessions) {
      if (!s.isOptional) adjustedTotal++;
    }
  }

  return {
    weekId,
    generatedAt: new Date().toISOString(),
    days,
    inputHash: computeInputHash(input),
    totalSessions: adjustedTotal,
    trainingDays: config.days,
  };
}

// =============================================================================
// STEP 2: Available modes
// =============================================================================

function getAvailableModes(style: TrainingStyle, experience: ExperienceLevel): TrainingMode[] {
  const canSpar = (style === 'gym_full' || style === 'sparring' || style === 'mixed')
    && (experience === 'intermediate' || experience === 'advanced');

  if (style === 'heavy_bag') {
    return ['combo', 'tempo', 'defense', 'cardio'];
  }
  return canSpar
    ? ['combo', 'tempo', 'defense', 'cardio', 'sparring']
    : ['combo', 'tempo', 'defense', 'cardio'];
}

// =============================================================================
// STEP 3: Weakness-adjusted weights
// =============================================================================

function computeAdjustedWeights(
  goal: TrainingGoal,
  ratings: GroupBreakdown,
  weekNumber: number,
): { offense: number; defense: number; conditioning: number } {
  const base = { ...GOAL_WEIGHTS[goal] };
  const groups: (keyof GroupBreakdown)[] = ['offense', 'defense', 'conditioning'];
  const avg = (ratings.offense + ratings.defense + ratings.conditioning) / 3;

  // Weakness adjustment: boost groups that are >10pts below average
  const deficits: { group: keyof GroupBreakdown; deficit: number }[] = [];
  for (const g of groups) {
    const deficit = avg - ratings[g];
    if (deficit > 10) {
      deficits.push({ group: g, deficit });
    }
  }

  if (deficits.length > 0) {
    for (const { group, deficit } of deficits) {
      const boost = Math.min(0.15, ((deficit - 10) / 20) * 0.15);
      base[group] += boost;
    }
  }

  // 4-week micro-periodization: cycle emphasis for natural variety
  // Week 1: slight offense lean, Week 2: defense, Week 3: conditioning, Week 4: balanced
  const cycle = weekNumber % 4;
  const microShift = 0.04;
  if (cycle === 0) {
    base.offense += microShift;
    base.defense -= microShift / 2;
    base.conditioning -= microShift / 2;
  } else if (cycle === 1) {
    base.defense += microShift;
    base.offense -= microShift / 2;
    base.conditioning -= microShift / 2;
  } else if (cycle === 2) {
    base.conditioning += microShift;
    base.offense -= microShift / 2;
    base.defense -= microShift / 2;
  }
  // cycle === 3: no shift (pure base weights)

  // Normalize
  const total = base.offense + base.defense + base.conditioning;
  base.offense /= total;
  base.defense /= total;
  base.conditioning /= total;

  return base;
}

// =============================================================================
// STEP 4: Allocate modes directly (replaces allocateToGroups + mapGroupsToModes)
// =============================================================================

interface SessionDraft {
  mode: TrainingMode;
  targetGroup: keyof GroupBreakdown;
  reason: string;
}

const MODE_TO_GROUP: Record<'combo' | 'defense' | 'tempo', keyof GroupBreakdown> = {
  combo: 'offense',
  defense: 'defense',
  tempo: 'conditioning',
};

function allocateModes(
  availableModes: TrainingMode[],
  totalSessions: number,
  weights: { offense: number; defense: number; conditioning: number },
  ratings: GroupBreakdown,
  experience: ExperienceLevel,
  frequency: TrainingFrequency,
  stance?: FighterStance,
): SessionDraft[] {
  const hasSparring = availableModes.includes('sparring');
  const avg = Math.round((ratings.offense + ratings.defense + ratings.conditioning) / 3);
  const sessions: SessionDraft[] = [];

  // 1. Reserve sparring: 1/week if available, 2 only for advanced + daily
  let sparringCount = 0;
  if (hasSparring) {
    sparringCount = (experience === 'advanced' && frequency === 'daily') ? 2 : 1;
  }

  // 2. Reserve cardio: 1 required session for 8+ total, 0 otherwise
  const cardioCount = totalSessions >= 8 ? 1 : 0;

  // 3. Split remaining between combo, defense, tempo
  const remaining = totalSessions - sparringCount - cardioCount;

  // Map group weights → mode weights: combo←offense, defense←defense, tempo←conditioning
  const coreModes: ('combo' | 'defense' | 'tempo')[] = ['combo', 'defense', 'tempo'];
  const modeWeights: Record<string, number> = {
    combo: weights.offense,
    defense: weights.defense,
    tempo: weights.conditioning,
  };

  // Largest-remainder method
  const raw = coreModes.map(m => ({ mode: m, value: modeWeights[m] * remaining }));
  const floored = raw.map(r => ({
    ...r,
    floor: Math.floor(r.value),
    remainder: r.value - Math.floor(r.value),
  }));
  const allocated = floored.reduce((sum, r) => sum + r.floor, 0);
  const leftover = remaining - allocated;

  floored.sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < leftover; i++) {
    floored[i].floor += 1;
  }

  // Minimum 1 of each core mode when remaining >= 3
  if (remaining >= 3) {
    const zeroModes = floored.filter(f => f.floor === 0);
    if (zeroModes.length > 0) {
      floored.sort((a, b) => b.floor - a.floor);
      for (const z of zeroModes) {
        const donor = floored.find(f => f.floor > 1 && f.mode !== z.mode);
        if (donor) {
          donor.floor -= 1;
          z.floor = 1;
        }
      }
    }
  }

  // --- Build session drafts ---
  const sLabel = stance && stance !== 'not_sure' ? stanceLabel(stance) : '';
  const sTag = sLabel ? ` ${sLabel.toLowerCase()}` : '';

  // Sparring sessions (alternate target group for variety)
  for (let i = 0; i < sparringCount; i++) {
    const targetGroup: keyof GroupBreakdown = i % 2 === 0 ? 'offense' : 'defense';
    sessions.push({
      mode: 'sparring',
      targetGroup,
      reason: sLabel
        ? `AI Sparring — live${sTag} rounds to sharpen ${targetGroup}`
        : `AI Sparring — live rounds to sharpen ${targetGroup}`,
    });
  }

  // Cardio session
  for (let i = 0; i < cardioCount; i++) {
    sessions.push({
      mode: 'cardio',
      targetGroup: 'conditioning',
      reason: ratings.conditioning < avg - 10
        ? `Conditioning (${ratings.conditioning}) needs work — building endurance`
        : `Keeping conditioning strong (${ratings.conditioning}) with dedicated cardio`,
    });
  }

  // Core mode sessions (combo, defense, tempo)
  for (const f of floored) {
    const targetGroup = MODE_TO_GROUP[f.mode];
    const rating = ratings[targetGroup];
    for (let i = 0; i < f.floor; i++) {
      let reason: string;
      if (rating < avg - 10) {
        reason = f.mode === 'combo'
          ? `Offense (${rating}) is below average — building${sTag} accuracy and combos`
          : f.mode === 'defense'
          ? `Defense (${rating}) is your weakest area — drilling guard and head movement`
          : `Conditioning (${rating}) needs work — building endurance`;
      } else {
        reason = f.mode === 'combo'
          ? `Sharpening${sTag} offense (${rating}) with guided combos`
          : f.mode === 'defense'
          ? `Maintaining defense (${rating}) with defense drills`
          : `Keeping conditioning strong (${rating}) with tempo work`;
      }
      sessions.push({ mode: f.mode, targetGroup, reason });
    }
  }

  return sessions;
}

// =============================================================================
// STEP 6: Distribute sessions across Mon-Sun (multiple per training day)
// =============================================================================

function distributeToDays(
  sessions: SessionDraft[],
  trainingDays: number,
  sessionsPerDay: number,
  weekId: string,
): ScheduleDay[] {
  const pattern = DAY_PATTERNS[trainingDays] || DAY_PATTERNS[Math.min(trainingDays, 7)];

  // Interleave sessions by group for variety across days
  const byGroup: Record<string, SessionDraft[]> = { offense: [], defense: [], conditioning: [] };
  for (const s of sessions) {
    byGroup[s.targetGroup].push(s);
  }
  const interleaved: SessionDraft[] = [];
  const groupKeys = ['offense', 'defense', 'conditioning'];
  let gi = 0;
  while (interleaved.length < sessions.length) {
    const key = groupKeys[gi % 3];
    if (byGroup[key].length > 0) {
      interleaved.push(byGroup[key].shift()!);
    }
    gi++;
    if (gi > sessions.length * 3) break;
  }

  // Build all 7 days
  const days: ScheduleDay[] = DAY_LABELS.map((label, idx) => ({
    dayIndex: idx,
    dayLabel: label,
    isRestDay: true,
    sessions: [],
  }));

  // Distribute sessions across training days, sessionsPerDay per day
  let sessionIdx = 0;
  for (const dayIdx of pattern) {
    days[dayIdx].isRestDay = false;
    for (let s = 0; s < sessionsPerDay && sessionIdx < interleaved.length; s++) {
      const draft = interleaved[sessionIdx];
      days[dayIdx].sessions.push({
        id: `${weekId}-${dayIdx}-${s}`,
        mode: draft.mode,
        label: MODE_LABELS[draft.mode],
        reason: draft.reason,
        targetGroup: draft.targetGroup,
        estimatedDuration: MODE_DURATIONS[draft.mode],
      });
      sessionIdx++;
    }
  }

  // Ensure within-day variety: if both sessions target the same group, swap with a neighbor
  for (const dayIdx of pattern) {
    const daySessions = days[dayIdx].sessions;
    if (daySessions.length === 2 && daySessions[0].targetGroup === daySessions[1].targetGroup) {
      // Try to swap second session with a session from an adjacent training day
      const currentDayPos = pattern.indexOf(dayIdx);
      for (let offset = 1; offset < pattern.length; offset++) {
        const neighborPos = (currentDayPos + offset) % pattern.length;
        const neighborDayIdx = pattern[neighborPos];
        const neighborSessions = days[neighborDayIdx].sessions;
        for (let ns = 0; ns < neighborSessions.length; ns++) {
          if (neighborSessions[ns].targetGroup !== daySessions[0].targetGroup) {
            // Swap
            const temp = daySessions[1];
            daySessions[1] = neighborSessions[ns];
            neighborSessions[ns] = temp;
            // Update IDs after swap
            daySessions[1].id = `${weekId}-${dayIdx}-1`;
            neighborSessions[ns].id = `${weekId}-${neighborDayIdx}-${ns}`;
            break;
          }
        }
        // Recheck after swap
        if (daySessions.length < 2 || daySessions[0].targetGroup !== daySessions[1].targetGroup) break;
      }
    }
  }

  return days;
}

// =============================================================================
// STEP 6b: Designate full workout days
// =============================================================================

function designateFullWorkoutDays(
  days: ScheduleDay[],
  count: number,
  weekId: string,
): void {
  if (count <= 0) return;

  // Find training days (non-rest) and pick the last N as full workout days
  const trainingDayIndices = days
    .filter(d => !d.isRestDay)
    .map(d => d.dayIndex);

  const fullWorkoutDayIndices = trainingDayIndices.slice(-count);

  for (const dayIdx of fullWorkoutDayIndices) {
    const day = days[dayIdx];
    // Replace all sessions with a single full workout session
    day.sessions = [{
      id: `${weekId}-${dayIdx}-0`,
      mode: 'combo',
      label: 'Full Workout',
      reason: 'Combo + Defense + Tempo in one session — builds all-round skill',
      targetGroup: 'offense',
      estimatedDuration: '~10-15 min',
      isFullWorkout: true,
    }];
  }
}

// =============================================================================
// STEP 7: Active recovery on rest days
// =============================================================================

function addActiveRecovery(days: ScheduleDay[], weekId: string, trainingDays: number): void {
  // Daily frequency has no rest days — skip
  if (trainingDays >= 7) return;

  const restDays = days.filter(d => d.isRestDay);
  if (restDays.length === 0) return;

  // 1 recovery day if few rest days, 2 if plenty
  const recoveryCount = restDays.length >= 4 ? 2 : 1;

  // Pick rest days spread across the week
  const picks: ScheduleDay[] = [];
  if (recoveryCount === 1) {
    picks.push(restDays[Math.floor(restDays.length / 2)]);
  } else {
    picks.push(restDays[Math.floor(restDays.length * 0.3)]);
    picks.push(restDays[Math.min(restDays.length - 1, Math.floor(restDays.length * 0.75))]);
  }

  for (const day of picks) {
    day.sessions.push({
      id: `${weekId}-${day.dayIndex}-recovery`,
      mode: 'cardio',
      label: 'Active Recovery',
      reason: 'Light cardio on rest days builds conditioning without overtraining',
      targetGroup: 'conditioning',
      estimatedDuration: 'Flex',
      isOptional: true,
    });
  }
}

// =============================================================================
// CACHE INVALIDATION
// =============================================================================

export function shouldRegenerate(
  cached: WeeklySchedule | null,
  currentInput: ScheduleInput,
): boolean {
  if (!cached) return true;
  if (cached.weekId !== getWeekId()) return true;
  if (cached.inputHash !== computeInputHash(currentInput)) return true;
  return false;
}
