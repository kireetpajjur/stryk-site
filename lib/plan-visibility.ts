import { GroupBreakdown } from './types';
import { GroupColors } from '@/constants/theme';

// =============================================================================
// PLAN VISIBILITY — Exposes the 4-week micro-periodization cycle to users
// The cycle is a subtle 4% weight shift — NOT a major focus change.
// =============================================================================

export interface CycleInfo {
  cycleWeek: 1 | 2 | 3 | 4;
  cycleName: string;
  cycleDescription: string;
  cycleColor: string;
  cycleIcon: string;
  emphasizedGroup: keyof GroupBreakdown | null;
}

const CYCLE_MAP: Record<number, CycleInfo> = {
  0: {
    cycleWeek: 1,
    cycleName: 'Offense Emphasis',
    cycleDescription: 'Slight emphasis on offense this week',
    cycleColor: GroupColors.offense,
    cycleIcon: 'flame.fill',
    emphasizedGroup: 'offense',
  },
  1: {
    cycleWeek: 2,
    cycleName: 'Defense Emphasis',
    cycleDescription: 'Slight emphasis on defense this week',
    cycleColor: GroupColors.defense,
    cycleIcon: 'shield.fill',
    emphasizedGroup: 'defense',
  },
  2: {
    cycleWeek: 3,
    cycleName: 'Conditioning Emphasis',
    cycleDescription: 'Slight emphasis on conditioning this week',
    cycleColor: GroupColors.conditioning,
    cycleIcon: 'bolt.fill',
    emphasizedGroup: 'conditioning',
  },
  3: {
    cycleWeek: 4,
    cycleName: 'Balanced Week',
    cycleDescription: 'Balanced training across all areas',
    cycleColor: '#9A9AAF',
    cycleIcon: 'circle.grid.3x3.fill',
    emphasizedGroup: null,
  },
};

/**
 * Get cycle info for a given week ID (e.g., "2026-W09").
 * Uses weekNumber % 4 to determine cycle position.
 */
export function getCycleInfo(weekId: string): CycleInfo {
  const weekNumber = parseInt(weekId.split('-W')[1], 10) || 0;
  const cycle = weekNumber % 4;
  return CYCLE_MAP[cycle];
}

/**
 * Get all 4 cycle weeks with the current one highlighted.
 * Useful for the plan modal overview.
 */
export function getAllCycleWeeks(weekId: string): (CycleInfo & { isCurrent: boolean })[] {
  const weekNumber = parseInt(weekId.split('-W')[1], 10) || 0;
  const currentCycle = weekNumber % 4;

  return [0, 1, 2, 3].map(cycle => ({
    ...CYCLE_MAP[cycle],
    isCurrent: cycle === currentCycle,
  }));
}

/**
 * Estimate rating improvements if the user follows the plan.
 * The cycle emphasis shifts weights by ~4%, which translates to
 * roughly +2-3 pts for emphasized group vs +1-2 for others.
 * Weakness targeting can boost this further.
 */
export function getProjectedImprovement(
  currentRatings: GroupBreakdown,
  weekId: string,
): { offense: number; defense: number; conditioning: number } {
  const info = getCycleInfo(weekId);
  const avg = (currentRatings.offense + currentRatings.defense + currentRatings.conditioning) / 3;

  const baseGain = (group: keyof GroupBreakdown) => {
    // Base improvement assumes consistent training
    let gain = 1.5;

    // Emphasized group gets a small boost
    if (info.emphasizedGroup === group) gain += 1;

    // Weak groups improve faster (matching the schedule's weakness targeting)
    const deficit = avg - currentRatings[group];
    if (deficit > 10) gain += Math.min(1.5, (deficit - 10) / 15);

    // Diminishing returns at higher ratings
    if (currentRatings[group] > 80) gain *= 0.6;
    else if (currentRatings[group] > 70) gain *= 0.8;

    return Math.round(gain);
  };

  return {
    offense: baseGain('offense'),
    defense: baseGain('defense'),
    conditioning: baseGain('conditioning'),
  };
}
