import {
  RatingBreakdown,
  Round,
  RoundType,
  TrainingMode,
  GroupBreakdown,
  DetailedBreakdown,
  RoundRatingBreakdown,
  CareerBreakdown,
  CardioActivityType,
} from './types';
import { CAREER_RATING_DECAY, CAREER_RATING_ROUNDS } from './constants';
import { RatingTiers } from '@/constants/theme';
import {
  calculateGroupBreakdown,
  getRecommendationForType,
  GROUP_LABELS,
  GROUP_WEIGHTS,
  SUB_METRIC_CREDIBILITY,
  isNewBreakdown,
  migrateOldBreakdown,
  normalizeBreakdown,
} from './scoring';

// Re-export scoring functions for convenience
export { calculateBreakdownForType, calculateRatingForType, getInsights } from './scoring';
export { getMetricGrade, getWeights, getTrainingTargets, getDisplayBreakdown } from './scoring';
export { getTrainingPrescription, compressScore, CREDIBILITY } from './scoring';
export { calculateGroupBreakdown, isNewBreakdown, migrateOldBreakdown, normalizeBreakdown } from './scoring';
export { GROUP_LABELS, GROUP_WEIGHTS, SUB_METRIC_CREDIBILITY, DETAIL_LABELS, getDetailLabel, ROUND_TYPE_RATING_SCALE } from './scoring';
export { METRIC_LABELS } from './scoring';
export { getImprovementTips } from './scoring';
export type { ImprovementTip } from './scoring';
export type { MetricGrade, TrainingPrescription } from './scoring';
export { calculateTrainingScore, calculateCardioScore, calculateBaseTrainingScore } from './training-scoring';

/** Calculate round rating — delegates to 3-group scoring */
export function calculateRoundRating(analysis: any, roundType: string): number {
  const type = (roundType as any) || 'bag';
  const result = calculateGroupBreakdown(analysis, type);
  return result.rating;
}

/** Calculate breakdown — returns new 3-group format */
export function calculateBreakdown(analysis: any, roundType: string): RoundRatingBreakdown {
  const type = (roundType as any) || 'bag';
  return calculateGroupBreakdown(analysis, type);
}

// =============================================================================
// PERFORMANCE MULTIPLIER
// Maps historical average training score to a progression rate multiplier.
// Users who perform well progress faster; users who struggle progress slower
// (but never zero — completing a session always counts).
// =============================================================================

export function getPerformanceMultiplier(avgScore: number | null): number {
  if (avgScore == null) return 1.0;   // No history — don't penalize new users
  if (avgScore >= 80) return 1.15;    // Reward excellence
  if (avgScore >= 65) return 1.0;     // Normal full progression
  if (avgScore >= 50) return 0.75;    // Slightly reduced
  if (avgScore >= 35) return 0.50;    // Noticeably reduced
  return 0.30;                        // Minimal — but never zero
}

// =============================================================================
// PROGRESSIVE DEFENSE DRILL ALGORITHM
// =============================================================================

const DRILL_BASE_GAIN: Record<number, number> = { 1: 2.5, 2: 3.5, 3: 5 };

export function calculateDrillRatingIncrement(
  currentRating: number,
  difficulty: number,
  performanceMultiplier: number = 1.0,
): number {
  const baseGain = DRILL_BASE_GAIN[difficulty] ?? 3;
  const increment = baseGain * performanceMultiplier * (1 - currentRating / 120);
  return Math.max(0, increment);
}

export function applyDrillRatingUpdate(
  currentRating: number,
  difficulty: number,
  performanceMultiplier: number = 1.0,
): number {
  const increment = calculateDrillRatingIncrement(currentRating, difficulty, performanceMultiplier);
  return Math.min(Math.round((currentRating + increment) * 100) / 100, 99);
}

// =============================================================================
// PROGRESSIVE COMBO OFFENSE ALGORITHM
// =============================================================================
// Each guided combo session improves offense rating immediately, so offense
// increases even if video analysis fails. Difficulty scales the gain.

const COMBO_BASE_GAIN: Record<number, number> = { 1: 2.5, 2: 3.5, 3: 5 };

export function applyComboOffenseUpdate(
  currentRating: number,
  difficulty: number,
  performanceMultiplier: number = 1.0,
): number {
  const baseGain = COMBO_BASE_GAIN[difficulty] ?? 3;
  const increment = baseGain * performanceMultiplier * (1 - currentRating / 120);
  return Math.min(Math.round((currentRating + Math.max(0, increment)) * 100) / 100, 99);
}

// =============================================================================
// PROGRESSIVE TEMPO ENDURANCE ALGORITHM
// =============================================================================
// Each tempo round improves endurance rating immediately, so conditioning
// increases even if video analysis fails. Longer sessions give more.

export function applyTempoEnduranceUpdate(
  currentRating: number,
  durationSeconds: number,
  performanceMultiplier: number = 1.0,
): number {
  const baseGain = 3;
  const durationBonus = durationSeconds >= 120 ? 1.2 : durationSeconds >= 90 ? 1.0 : 0.8;
  const increment = baseGain * durationBonus * performanceMultiplier * (1 - currentRating / 120);
  return Math.min(Math.round((currentRating + Math.max(0, increment)) * 100) / 100, 99);
}

// =============================================================================
// PROGRESSIVE SPARRING ALGORITHM
// Updates BOTH defense and offense ratings at 70% of normal session gain.
// =============================================================================

const SPARRING_GAIN_FACTOR = 0.7;

export function applySparringRatingUpdate(
  currentDefense: number,
  currentOffense: number,
  difficulty: number,
  performanceMultiplier: number = 1.0,
): { newDefenseRating: number; newOffenseRating: number } {
  const defBaseGain = DRILL_BASE_GAIN[difficulty] ?? 3;
  const defIncrement = defBaseGain * SPARRING_GAIN_FACTOR * performanceMultiplier * (1 - currentDefense / 120);
  const newDefenseRating = Math.min(
    Math.round((currentDefense + Math.max(0, defIncrement)) * 100) / 100,
    99,
  );

  const offBaseGain = COMBO_BASE_GAIN[difficulty] ?? 3;
  const offIncrement = offBaseGain * SPARRING_GAIN_FACTOR * performanceMultiplier * (1 - currentOffense / 120);
  const newOffenseRating = Math.min(
    Math.round((currentOffense + Math.max(0, offIncrement)) * 100) / 100,
    99,
  );

  return { newDefenseRating, newOffenseRating };
}

// =============================================================================
// PROGRESSIVE CARDIO CONDITIONING ALGORITHM
// =============================================================================

const CARDIO_BASE_GAIN: Record<CardioActivityType, number> = {
  jump_rope: 3.5,
  shadow_boxing: 3,
  burpees: 3,
  running: 2.5,
  treadmill: 2.5,
  cycling: 2,
  other: 1.5,
};

function getCardioDurationMultiplier(durationSeconds: number): number {
  const minutes = durationSeconds / 60;
  if (minutes < 10) return 0.5;
  if (minutes < 20) return 0.75;
  if (minutes < 30) return 1.0;
  if (minutes < 45) return 1.15;
  if (minutes < 60) return 1.25;
  return 1.3;
}

export function calculateCardioRatingIncrement(
  currentRating: number,
  activityType: CardioActivityType,
  durationSeconds: number,
): number {
  const baseGain = CARDIO_BASE_GAIN[activityType] ?? 3;
  const durationMult = getCardioDurationMultiplier(durationSeconds);
  const gain = baseGain * durationMult * (1 - currentRating / 120);
  return Math.max(0, gain);
}

export function applyCardioRatingUpdate(
  currentRating: number,
  activityType: CardioActivityType,
  durationSeconds: number,
): number {
  const increment = calculateCardioRatingIncrement(currentRating, activityType, durationSeconds);
  return Math.min(Math.round((currentRating + increment) * 100) / 100, 99);
}

// =============================================================================
// TRAINING CONSISTENCY (career-level bonus)
// =============================================================================

/**
 * Training consistency based on total activity in last 30 days.
 * Counts BOTH in-app training sessions AND video uploads (completed rounds).
 * Someone uploading sparring/bag/pad videos regularly is training consistently
 * even if they don't use the in-app training modes.
 * 20+ activities/month = 99, scales linearly below that.
 */
export function calculateTrainingConsistency(rounds: Round[], recentSessionCount: number = 0): number {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recentRoundCount = rounds.filter(
    (r) => r.status === 'completed' && new Date(r.created_at).getTime() >= thirtyDaysAgo
  ).length;
  // Total activity = training sessions + video rounds (deduplicated: training rounds
  // are already counted in recentSessionCount via training_sessions table, but they also
  // appear in rounds. Use the larger of the two to avoid double-counting while ensuring
  // both video-only users and training-only users get credit.)
  const totalActivity = Math.max(recentRoundCount, recentSessionCount);
  return Math.min(99, Math.round((totalActivity / 20) * 99));
}

// =============================================================================
// CROSS-ROUND STAMINA (career-level bonus)
// =============================================================================

/**
 * Session duration score + multi-round session bonus.
 * - Total training minutes in last 30 days → score (target: 120+ min/month = 100)
 * - Bonus for multi-round sessions (sessions with >1 round)
 */
export function calculateCrossRoundStamina(rounds: Round[]): number {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recentRounds = rounds.filter((r) =>
    r.status === 'completed' && new Date(r.created_at).getTime() >= thirtyDaysAgo
  );

  // Total training minutes
  const totalSeconds = recentRounds.reduce((sum, r) => sum + (r.duration_seconds || 120), 0);
  const totalMinutes = totalSeconds / 60;
  const durationScore = Math.min(99, Math.round((totalMinutes / 120) * 100));

  // Multi-round session bonus: count sessions with >1 round
  const sessionIds = new Set(
    recentRounds.filter((r) => r.training_session_id).map((r) => r.training_session_id)
  );
  const multiRoundBonus = Math.min(20, sessionIds.size * 5); // up to 20 bonus points

  return Math.min(99, durationScore + multiRoundBonus);
}

// =============================================================================
// CAREER RATING
// =============================================================================

/**
 * Career rating from last N completed rounds.
 * Returns new CareerBreakdown format.
 *
 * Handles mixed old/new round breakdowns via format detection.
 *
 * Blend ratios (video / training):
 *   Offense  = 60% video analysis + 40% combo_offense_rating
 *   Defense  = 60% video analysis + 40% defense_drill_rating
 *   Conditioning = 25% video endurance + 20% tempo rating + 25% cardio rating + 15% consistency + 15% stamina
 *
 * Training momentum: when a user trains consistently (4+ sessions/month) and
 * their training ratings outpace video scores, a small bonus (up to +8 per group)
 * lifts career scores so improvement from training is always visible. Scales with
 * session count and disappears naturally as video catches up.
 *
 * Video uploads do the heavy lifting; training sessions give steady, visible gains.
 */
export function calculateCareerRating(
  rounds: Round[],
  defenseDrillRating: number = 50,
  cardioConditioningRating: number = 50,
  comboOffenseRating: number = 50,
  tempoEnduranceRating: number = 50,
  recentSessionCount: number = 0,
): {
  rating: number;
  breakdown: CareerBreakdown;
} {
  const completedRounds = rounds
    .filter((r) => r.status === 'completed' && r.rating !== null)
    .slice(0, CAREER_RATING_ROUNDS);

  // Calculate career-level bonuses from ALL rounds + training sessions
  const trainingConsistency = calculateTrainingConsistency(rounds, recentSessionCount);
  const crossRoundStamina = calculateCrossRoundStamina(rounds);

  if (completedRounds.length === 0) {
    // No analyzed rounds — progressive ratings + consistency are the only signals
    const baseOffense = comboOffenseRating;
    const baseDefense = defenseDrillRating;
    const baseConditioning = Math.round(
      tempoEnduranceRating * 0.45 +
      cardioConditioningRating * 0.25 +
      trainingConsistency * 0.15 +
      crossRoundStamina * 0.15
    );
    const groups = { offense: baseOffense, defense: baseDefense, conditioning: baseConditioning };
    const rating = Math.min(Math.max(Math.round(
      (groups.offense * GROUP_WEIGHTS.offense +
       groups.defense * GROUP_WEIGHTS.defense +
       groups.conditioning * GROUP_WEIGHTS.conditioning) * 10
    ), 0), 1000);
    return {
      rating,
      breakdown: {
        groups,
        detail: {
          accuracy: comboOffenseRating,
          comboDepth: comboOffenseRating,
          headMovement: defenseDrillRating,
          footwork: 50,
          endurance: tempoEnduranceRating,
          workRate: tempoEnduranceRating,
        },
        rating,
        trainingConsistency,
        crossRoundStamina,
      },
    };
  }

  // --- Weighted average of per-round sub-metrics ---
  // Sparring rounds get full influence across all metrics.
  // Bag/pad rounds are dampened relative to sparring for offense/conditioning.
  // Defense: ONLY sparring influences career defense. Bag/pad can't evaluate
  // defense properly — per-round defense is shown for feedback but doesn't
  // feed into career defense calculation.
  const NON_SPARRING_DAMPENING = 0.75;

  let offenseWeightSum = 0;
  let defenseWeightSum = 0;
  let conditioningWeightSum = 0;
  const detailSums: Record<keyof DetailedBreakdown, number> = {
    accuracy: 0, comboDepth: 0, headMovement: 0, footwork: 0, endurance: 0, workRate: 0,
  };

  completedRounds.forEach((round, i) => {
    const baseWeight = Math.pow(CAREER_RATING_DECAY, i);
    const isSparring = round.type === 'sparring';

    if (round.rating_breakdown) {
      const normalized = normalizeBreakdown(round.rating_breakdown as any);
      if (normalized) {
        // Offense & conditioning no longer have per-round credibility discount,
        // so no normalization needed — use stored detail scores directly.
        // Bag/pad rounds get dampened weight so they can't drag down sparring averages.
        const offCondWeight = isSparring ? baseWeight : baseWeight * NON_SPARRING_DAMPENING;
        offenseWeightSum += offCondWeight;
        conditioningWeightSum += offCondWeight;
        detailSums.accuracy += normalized.detail.accuracy * offCondWeight;
        detailSums.comboDepth += normalized.detail.comboDepth * offCondWeight;
        detailSums.endurance += normalized.detail.endurance * offCondWeight;
        detailSums.workRate += normalized.detail.workRate * offCondWeight;

        // Defense: ONLY sparring rounds influence career defense score
        if (isSparring) {
          defenseWeightSum += baseWeight;
          detailSums.headMovement += normalized.detail.headMovement * baseWeight;
          detailSums.footwork += normalized.detail.footwork * baseWeight;
        }
      }
    }
  });

  // Video-only sub-metrics (weighted averages from analysis rounds)
  // Fallbacks use progressive ratings so training always contributes even without video analysis
  const videoAccuracy = offenseWeightSum > 0 ? Math.round(detailSums.accuracy / offenseWeightSum) : comboOffenseRating;
  const videoComboDepth = offenseWeightSum > 0 ? Math.round(detailSums.comboDepth / offenseWeightSum) : comboOffenseRating;
  const videoHeadMovement = defenseWeightSum > 0 ? Math.round(detailSums.headMovement / defenseWeightSum) : defenseDrillRating;
  const videoFootwork = defenseWeightSum > 0 ? Math.round(detailSums.footwork / defenseWeightSum) : 50;
  const videoEndurance = conditioningWeightSum > 0 ? Math.round(detailSums.endurance / conditioningWeightSum) : tempoEnduranceRating;
  const videoWorkRate = conditioningWeightSum > 0 ? Math.round(detailSums.workRate / conditioningWeightSum) : tempoEnduranceRating;

  // Blend at sub-metric level so displayed values always match their group score.
  // Credibility scaling: with no video evidence, training rating fills 100%.
  // As video evidence grows (up to credibility=1), blend reaches full 70/30.
  const offCredibility = Math.min(1, offenseWeightSum);
  const defCredibility = Math.min(1, defenseWeightSum);
  const condCredibility = Math.min(1, conditioningWeightSum);

  const trainingConditioning = Math.round(
    tempoEnduranceRating * 0.27 +
    cardioConditioningRating * 0.33 +
    trainingConsistency * 0.20 +
    crossRoundStamina * 0.20
  );

  const detail: DetailedBreakdown = {
    accuracy: Math.round(videoAccuracy * (0.70 * offCredibility) + comboOffenseRating * (1 - 0.70 * offCredibility)),
    comboDepth: Math.round(videoComboDepth * (0.70 * offCredibility) + comboOffenseRating * (1 - 0.70 * offCredibility)),
    headMovement: Math.round(videoHeadMovement * (0.70 * defCredibility) + defenseDrillRating * (1 - 0.70 * defCredibility)),
    footwork: Math.round(videoFootwork * (0.70 * defCredibility) + defenseDrillRating * (1 - 0.70 * defCredibility)),
    endurance: Math.round(videoEndurance * (0.70 * condCredibility) + trainingConditioning * (1 - 0.70 * condCredibility)),
    workRate: Math.round(videoWorkRate * (0.70 * condCredibility) + trainingConditioning * (1 - 0.70 * condCredibility)),
  };

  // Group scores derived directly from blended sub-metrics
  const videoOffense = Math.round(videoAccuracy * 0.55 + videoComboDepth * 0.45);
  const videoDefense = Math.round(videoHeadMovement * 0.55 + videoFootwork * 0.45);
  const videoConditioning = Math.round(videoEndurance * 0.55 + videoWorkRate * 0.45);

  let offense = Math.round(detail.accuracy * 0.55 + detail.comboDepth * 0.45);
  let defense = Math.round(detail.headMovement * 0.55 + detail.footwork * 0.45);
  let conditioning = Math.round(detail.endurance * 0.55 + detail.workRate * 0.45);

  // Training momentum: when consistent training outpaces video scores,
  // apply a modest upward adjustment to career group scores. This ensures
  // users see visible progress from training even when video analysis
  // hasn't caught up (camera quality, opponent difficulty, lighting, etc.).
  // Scales with training effort and disappears naturally as video improves.
  const MOMENTUM_FACTOR = 0.15;
  const MOMENTUM_CAP = 8;
  const MIN_SESSIONS_FOR_MOMENTUM = 4;

  if (recentSessionCount >= MIN_SESSIONS_FOR_MOMENTUM) {
    const sessionScale = Math.min(1, recentSessionCount / 20);

    const offGap = Math.max(0, comboOffenseRating - videoOffense);
    const offBonus = Math.min(MOMENTUM_CAP, Math.round(offGap * MOMENTUM_FACTOR * sessionScale));
    offense = Math.min(99, offense + offBonus);
    detail.accuracy = Math.min(99, detail.accuracy + offBonus);
    detail.comboDepth = Math.min(99, detail.comboDepth + offBonus);

    const defGap = Math.max(0, defenseDrillRating - videoDefense);
    const defBonus = Math.min(MOMENTUM_CAP, Math.round(defGap * MOMENTUM_FACTOR * sessionScale));
    defense = Math.min(99, defense + defBonus);
    detail.headMovement = Math.min(99, detail.headMovement + defBonus);
    detail.footwork = Math.min(99, detail.footwork + defBonus);

    const condGap = Math.max(0, trainingConditioning - videoConditioning);
    const condBonus = Math.min(MOMENTUM_CAP, Math.round(condGap * MOMENTUM_FACTOR * sessionScale));
    conditioning = Math.min(99, conditioning + condBonus);
    detail.endurance = Math.min(99, detail.endurance + condBonus);
    detail.workRate = Math.min(99, detail.workRate + condBonus);
  }

  const groups: GroupBreakdown = { offense, defense, conditioning };

  // Rating = weighted sum of groups × 10
  const rawRating = Math.round(
    (groups.offense * GROUP_WEIGHTS.offense +
     groups.defense * GROUP_WEIGHTS.defense +
     groups.conditioning * GROUP_WEIGHTS.conditioning) * 10
  );

  // Career rating cap by evidence type:
  // Bag-only: max ~700 (can't evaluate accuracy/defense/timing against opponent)
  // Padwork: max ~750 (pad holder adds timing/accuracy but no real defense test)
  // Sparring: uncapped (full fight simulation)
  const sparringCount = completedRounds.filter(r => r.type === 'sparring').length;
  const hasPadwork = completedRounds.some(r => r.type === 'padwork');
  let maxCareerRating: number;
  if (sparringCount >= 5) {
    maxCareerRating = 1000;
  } else if (sparringCount > 0) {
    maxCareerRating = 750 + Math.round((sparringCount / 5) * 250);
  } else if (hasPadwork) {
    maxCareerRating = 750;
  } else {
    maxCareerRating = 700;
  }

  const rating = Math.min(Math.max(rawRating, 0), maxCareerRating);

  return {
    rating,
    breakdown: {
      groups,
      detail,
      rating,
      trainingConsistency,
      crossRoundStamina,
    },
  };
}

export function getRatingTier(rating: number) {
  return RatingTiers.find((t) => rating >= t.min && rating <= t.max) || RatingTiers[0];
}

export function getWeakestGroup(breakdown: CareerBreakdown | RoundRatingBreakdown): keyof GroupBreakdown {
  const g = breakdown.groups;
  if (g.offense <= g.defense && g.offense <= g.conditioning) return 'offense';
  if (g.defense <= g.conditioning) return 'defense';
  return 'conditioning';
}

/** Get training recommendation based on weakest group */
export function getRecommendation(breakdown: RatingBreakdown | RoundRatingBreakdown | CareerBreakdown): {
  group: keyof GroupBreakdown;
  mode: TrainingMode;
  message: string;
} {
  const rec = getRecommendationForType(breakdown);
  return { group: rec.group, mode: rec.mode, message: rec.message };
}

// Legacy compat: getWeakestSkill → delegates to getWeakestGroup
export function getWeakestSkill(breakdown: RatingBreakdown): keyof RatingBreakdown {
  let weakest: keyof RatingBreakdown = 'accuracy';
  let weakestValue = breakdown.accuracy;

  for (const [key, value] of Object.entries(breakdown) as [keyof RatingBreakdown, number][]) {
    if (value < weakestValue) {
      weakest = key;
      weakestValue = value;
    }
  }

  return weakest;
}
