import {
  AnalysisResult,
  TrainingMode,
  TrainingMetric,
  TrainingScoreBreakdown,
  CardioActivityType,
} from './types';

// =============================================================================
// TRAINING-SPECIFIC SCORING (0-100)
// Measures how well the user followed AI instructions during a training session.
// This is separate from the career fighter rating (0-1000).
// =============================================================================

function clamp(value: number, min = 0, max = 99): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function weightedAverage(metrics: { value: number; weight: number }[]): number {
  const total = metrics.reduce((sum, m) => sum + m.value * m.weight, 0);
  return clamp(total);
}

/**
 * Compute endurance using 3-part formula:
 * - Sustained Intensity (40%): PPM vs ceiling
 * - Fatigue Resistance (35%): first-third vs last-third curve drop
 * - Late-Round Output (25%): final intervals vs ceiling
 * Falls back to fatigue_drop_pct + PPM if curve is insufficient.
 */
function computeEndurance(a: AnalysisResult): number {
  const ppmCeiling = 90;
  const curve = a.fatigue_curve;

  if (curve && curve.length >= 3) {
    const sustainedIntensity = Math.min(99, (a.punches_per_minute / ppmCeiling) * 100);

    const thirdLen = Math.max(1, Math.floor(curve.length / 3));
    const firstThird = curve.slice(0, thirdLen);
    const lastThird = curve.slice(curve.length - thirdLen);
    const firstAvg = firstThird.reduce((s, v) => s + v, 0) / firstThird.length;
    const lastAvg = lastThird.reduce((s, v) => s + v, 0) / lastThird.length;
    let fatigueResistance = 50;
    if (firstAvg > 0) {
      const dropPct = Math.max(0, ((firstAvg - lastAvg) / firstAvg) * 100);
      fatigueResistance = Math.max(0, 100 - dropPct * 2);
    }

    const lastTwo = curve.slice(-2);
    const lateAvg = lastTwo.reduce((s, v) => s + v, 0) / lastTwo.length;
    const lateRoundOutput = Math.min(99, (lateAvg / ppmCeiling) * 100);

    return clamp(sustainedIntensity * 0.40 + fatigueResistance * 0.35 + lateRoundOutput * 0.25);
  }

  // Fallback: PPM level + fatigue drop
  const ppmScore = Math.min(99, (a.punches_per_minute / ppmCeiling) * 100);
  const fatigueScore = Math.max(0, 100 - a.fatigue_drop_pct);
  return clamp(ppmScore * 0.5 + fatigueScore * 0.5);
}

// --- COMBO MODE ---

function scoreCombo(a: AnalysisResult): TrainingScoreBreakdown {
  // Combo Completion: combo_count + avg_combo_length vs benchmarks
  const comboCountScore = clamp((a.combo_count / 12) * 100);
  const comboLengthScore = clamp(((a.avg_combo_length - 1) / 4) * 100);
  const comboCompletion = clamp(comboCountScore * 0.5 + comboLengthScore * 0.5);

  // Punch Accuracy: accuracy_pct * 0.6 + clean_contact_rate * 0.4
  const punchAccuracy = clamp(a.accuracy_pct * 0.6 + a.clean_contact_rate * 0.4);

  // Output: PPM vs guided-combo benchmark (lower ceiling due to rest between prompts)
  const output = clamp((a.punches_per_minute / 45) * 100);

  const endurance = computeEndurance(a);

  const metrics: TrainingMetric[] = [
    {
      key: 'combo_completion',
      label: 'Combo Completion',
      value: comboCompletion,
      description: 'How well you completed the called combos',
    },
    {
      key: 'punch_accuracy',
      label: 'Punch Accuracy',
      value: punchAccuracy,
      description: 'Clean contact rate and overall accuracy',
    },
    {
      key: 'output',
      label: 'Output',
      value: output,
      description: 'Punching volume and work rate',
    },
    {
      key: 'endurance',
      label: 'Endurance',
      value: endurance,
      description: 'Ability to maintain pace through the session',
    },
  ];

  const score = weightedAverage([
    { value: comboCompletion, weight: 0.30 },
    { value: punchAccuracy, weight: 0.25 },
    { value: output, weight: 0.25 },
    { value: endurance, weight: 0.20 },
  ]);

  return { mode: 'combo', score, metrics, judgeSummary: a.judge_summary };
}

// --- DEFENSE MODE ---

function scoreDefense(a: AnalysisResult): TrainingScoreBreakdown {
  // Head Movement (30%): core defense metric — slips, rolls, ducks
  // Phase 1 expects ~8-15 defensive moves in 28s. Use defense_slips + defensive_responsibility.
  const slips = a.defense_slips ?? 0;
  const slipScore = clamp((slips / 12) * 100);
  const defResponsibility = a.defensive_responsibility ?? 50;
  const headMovement = clamp(slipScore * 0.55 + defResponsibility * 0.45);

  // Counter Punching (25%): Phase 2 involves defense + counter combos.
  // Expect ~6-10 counter-punches (hooks + crosses). Blend with accuracy + timing.
  const counterPunches = a.punch_breakdown
    ? a.punch_breakdown.hooks + a.punch_breakdown.crosses
    : 0;
  const counterVolume = clamp((counterPunches / 8) * 100);
  const counterAccuracy = clamp(a.accuracy_pct * 0.5 + a.clean_contact_rate * 0.5);
  const counterTiming = a.timing_score ?? 50;
  const counterPunching = clamp(counterVolume * 0.40 + counterAccuracy * 0.35 + counterTiming * 0.25);

  // Footwork & Angles (25%): Phase 3 involves pivots, lateral steps, angles.
  // footwork_score from video is the primary signal.
  const footwork = clamp(a.footwork_score ?? 50);

  // Guard Discipline (20%): guard maintenance between defensive movements.
  // Softer curve: 0-3 drops = excellent, 4-6 = good, 7-10 = needs work, 10+ = poor.
  const guardDrops = a.defense_guard_drops ?? 3;
  const guardDiscipline = clamp(100 - Math.pow(guardDrops, 1.4) * 5);

  const metrics: TrainingMetric[] = [
    {
      key: 'head_movement',
      label: 'Head Movement',
      value: headMovement,
      description: `${slips} slips/rolls detected — defensive reactions and head discipline`,
    },
    {
      key: 'counter_punching',
      label: 'Counter Punching',
      value: counterPunching,
      description: `${counterPunches} counters thrown — accuracy and timing after defense`,
    },
    {
      key: 'footwork',
      label: 'Footwork & Angles',
      value: footwork,
      description: 'Pivots, lateral movement, and stance discipline',
    },
    {
      key: 'guard_discipline',
      label: 'Guard Discipline',
      value: guardDiscipline,
      description: `${guardDrops} guard drops — maintaining guard between movements`,
    },
  ];

  const score = weightedAverage([
    { value: headMovement, weight: 0.30 },
    { value: counterPunching, weight: 0.25 },
    { value: footwork, weight: 0.25 },
    { value: guardDiscipline, weight: 0.20 },
  ]);

  return { mode: 'defense', score, metrics, judgeSummary: a.judge_summary };
}

// --- TEMPO MODE ---

function scoreTempo(a: AnalysisResult): TrainingScoreBreakdown {
  // Pace Accuracy: PPM distance from 65 target (closer = better)
  const ppmDistance = Math.abs(a.punches_per_minute - 65);
  const paceAccuracy = clamp(100 - ppmDistance * 2);

  // Phase Adaptation: fatigue_curve upward trend (tempo should increase)
  const curve = a.fatigue_curve;
  let trendScore = 50;
  if (curve.length >= 2) {
    const firstHalf = curve.slice(0, Math.floor(curve.length / 2));
    const secondHalf = curve.slice(Math.floor(curve.length / 2));
    const firstAvg = firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length;
    const ramp = secondAvg - firstAvg;
    // Positive ramp is good for tempo (building intensity)
    trendScore = clamp(50 + ramp * 3);
  }

  // Output: PPM vs 30-80 range
  const output = clamp(((a.punches_per_minute - 30) / 50) * 100);

  const endurance = computeEndurance(a);

  const metrics: TrainingMetric[] = [
    {
      key: 'pace_accuracy',
      label: 'Pace Accuracy',
      value: paceAccuracy,
      description: 'How closely you matched the target tempo',
    },
    {
      key: 'phase_adaptation',
      label: 'Phase Adaptation',
      value: trendScore,
      description: 'Ability to build intensity through phases',
    },
    {
      key: 'output',
      label: 'Output',
      value: output,
      description: 'Overall punching volume',
    },
    {
      key: 'endurance',
      label: 'Endurance',
      value: endurance,
      description: 'Sustained effort through the round',
    },
  ];

  const score = weightedAverage([
    { value: paceAccuracy, weight: 0.30 },
    { value: trendScore, weight: 0.25 },
    { value: output, weight: 0.25 },
    { value: endurance, weight: 0.20 },
  ]);

  return { mode: 'tempo', score, metrics, judgeSummary: a.judge_summary };
}

// --- SPARRING MODE ---

function scoreSparring(a: AnalysisResult): TrainingScoreBreakdown {
  // Defense Response (25%): slips + defensive_responsibility
  const slips = a.defense_slips ?? 0;
  const slipScore = clamp((slips / 15) * 100);
  const defResponsibility = a.defensive_responsibility ?? 50;
  const defenseResponse = clamp(slipScore * 0.55 + defResponsibility * 0.45);

  // Counter Accuracy (25%): hooks/crosses/uppercuts volume + accuracy + timing
  const counterPunches = a.punch_breakdown
    ? a.punch_breakdown.hooks + a.punch_breakdown.crosses + a.punch_breakdown.uppercuts
    : 0;
  const counterVolume = clamp((counterPunches / 12) * 100);
  const counterAccuracy = clamp(a.accuracy_pct * 0.5 + a.clean_contact_rate * 0.5);
  const counterTiming = a.timing_score ?? 50;
  const counterScore = clamp(counterVolume * 0.40 + counterAccuracy * 0.35 + counterTiming * 0.25);

  // Punch Output (20%): PPM vs 40 ceiling (sparring is lower output than pure bag work)
  const punchOutput = clamp((a.punches_per_minute / 40) * 100);

  // Composure (15%): fatigue curve flatness
  const curve = a.fatigue_curve;
  let composure = 50;
  if (curve && curve.length >= 3) {
    const thirdLen = Math.max(1, Math.floor(curve.length / 3));
    const firstThird = curve.slice(0, thirdLen);
    const lastThird = curve.slice(curve.length - thirdLen);
    const firstAvg = firstThird.reduce((s, v) => s + v, 0) / firstThird.length;
    const lastAvg = lastThird.reduce((s, v) => s + v, 0) / lastThird.length;
    if (firstAvg > 0) {
      const dropPct = Math.max(0, ((firstAvg - lastAvg) / firstAvg) * 100);
      composure = clamp(100 - dropPct * 2);
    }
  }

  // Ring Generalship (15%): ring_generalship_score or endurance fallback
  const ringGeneralship = clamp(a.ring_generalship_score ?? computeEndurance(a));

  const metrics: TrainingMetric[] = [
    {
      key: 'defense_response',
      label: 'Defense Response',
      value: defenseResponse,
      description: `${slips} defensive reactions — slips, catches, and defensive responsibility`,
    },
    {
      key: 'counter_accuracy',
      label: 'Counter Accuracy',
      value: counterScore,
      description: `${counterPunches} counters thrown — timing and accuracy on counter-punches`,
    },
    {
      key: 'punch_output',
      label: 'Punch Output',
      value: punchOutput,
      description: 'Volume and work rate during counter windows',
    },
    {
      key: 'composure',
      label: 'Composure',
      value: composure,
      description: 'Maintaining consistent output under pressure across rounds',
    },
    {
      key: 'ring_generalship',
      label: 'Ring Generalship',
      value: ringGeneralship,
      description: 'Overall ring control, positioning, and tactical awareness',
    },
  ];

  const score = weightedAverage([
    { value: defenseResponse, weight: 0.25 },
    { value: counterScore, weight: 0.25 },
    { value: punchOutput, weight: 0.20 },
    { value: composure, weight: 0.15 },
    { value: ringGeneralship, weight: 0.15 },
  ]);

  return { mode: 'sparring', score, metrics, judgeSummary: a.judge_summary };
}

// =============================================================================
// CARDIO SESSION SCORING (0-100)
// =============================================================================

const CARDIO_ACTIVITY_SCORES: Record<CardioActivityType, number> = {
  jump_rope: 95,
  shadow_boxing: 82,
  burpees: 82,
  running: 68,
  treadmill: 68,
  cycling: 55,
  other: 40,
};

function getCardioDurationScore(durationSeconds: number): number {
  const minutes = durationSeconds / 60;
  if (minutes < 5) return 15;
  if (minutes < 10) return 35;
  if (minutes < 20) return 55;
  if (minutes < 30) return 72;
  if (minutes < 45) return 85;
  if (minutes < 60) return 92;
  return 97;
}

/**
 * Score a cardio session 0-100 based on activity type and duration.
 * Activity type (50%): boxing-relevant activities score higher.
 * Duration (50%): longer sessions score higher with diminishing returns.
 */
export function calculateCardioScore(
  activityType: CardioActivityType,
  durationSeconds: number,
): TrainingScoreBreakdown {
  const activityScore = CARDIO_ACTIVITY_SCORES[activityType] ?? 40;
  const durationScore = getCardioDurationScore(durationSeconds);
  const score = clamp(Math.round(activityScore * 0.50 + durationScore * 0.50));

  const minutes = Math.round(durationSeconds / 60);

  return {
    mode: 'cardio',
    score,
    metrics: [
      { key: 'activity_value', label: 'Activity Value', value: activityScore, description: `${activityType.replace('_', ' ')} — boxing relevance` },
      { key: 'duration', label: 'Duration', value: durationScore, description: `${minutes} min session` },
    ],
    judgeSummary: `${minutes} min session. ${activityType === 'jump_rope' ? 'Jump rope is top-tier conditioning.' : activityType === 'shadow_boxing' ? 'Shadow boxing builds rhythm and cardio.' : 'Good cardio work.'}`,
  };
}

// =============================================================================
// BASE TRAINING SCORE (no video analysis)
// Scores sessions that don't have round analysis using difficulty + duration.
// =============================================================================

function getDifficultyScore(difficulty: number): number {
  if (difficulty >= 3) return 75;
  if (difficulty >= 2) return 60;
  return 45;
}

function getTrainingDurationScore(durationSeconds: number): number {
  const minutes = durationSeconds / 60;
  if (minutes < 0.5) return 25;
  if (minutes < 1) return 40;
  if (minutes < 1.5) return 55;
  if (minutes < 2) return 68;
  if (minutes < 3) return 80;
  return 90;
}

/**
 * Score a training session 0-100 when no video analysis is available.
 * Difficulty (60%): harder sessions show higher skill commitment.
 * Duration (40%): longer sessions show sustained effort.
 */
export function calculateBaseTrainingScore(
  mode: TrainingMode,
  durationSeconds: number,
  difficulty: number,
): TrainingScoreBreakdown {
  const diffScore = getDifficultyScore(difficulty);
  const durScore = getTrainingDurationScore(durationSeconds);
  const score = clamp(Math.round(diffScore * 0.60 + durScore * 0.40));

  const modeLabels: Record<string, string> = {
    combo: 'Combo drill',
    tempo: 'Tempo round',
    defense: 'Defense drill',
    sparring: 'Sparring session',
  };
  const minutes = Math.round(durationSeconds / 60);

  return {
    mode,
    score,
    metrics: [
      { key: 'difficulty', label: 'Difficulty', value: diffScore, description: `Level ${difficulty} session` },
      { key: 'duration', label: 'Duration', value: durScore, description: `${minutes} min session` },
    ],
    judgeSummary: `${modeLabels[mode] ?? 'Training'} completed — ${minutes} min at difficulty ${difficulty}.`,
  };
}

// =============================================================================
// PUBLIC API
// =============================================================================

export function calculateTrainingScore(
  analysis: AnalysisResult,
  mode: TrainingMode,
): TrainingScoreBreakdown | null {
  switch (mode) {
    case 'combo':
      return scoreCombo(analysis);
    case 'defense':
      return scoreDefense(analysis);
    case 'tempo':
      return scoreTempo(analysis);
    case 'sparring':
      return scoreSparring(analysis);
    case 'cardio':
      return null; // Use calculateCardioScore() directly — no video analysis
    default:
      return null;
  }
}
