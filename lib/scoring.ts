import {
  AnalysisResult,
  RatingBreakdown,
  RoundType,
  TrainingMode,
  GroupBreakdown,
  DetailedBreakdown,
  RoundRatingBreakdown,
} from './types';

// =============================================================================
// PER-TYPE BENCHMARKS — raised to pro standards
// =============================================================================

interface Benchmark {
  floor: number;
  mid: number;
  ceiling: number;
}

interface TypeBenchmarks {
  ppm: Benchmark;
  accuracy_pct: Benchmark;
  clean_contact_rate: Benchmark;
  combos_per_min: Benchmark;
  avg_combo_length: Benchmark;
  defense_slips: Benchmark;
  defense_guard_drops: Benchmark;
  opponent_landed?: Benchmark;
  counters_thrown?: Benchmark;
}

export const BENCHMARKS: Record<RoundType, TypeBenchmarks> = {
  bag: {
    ppm:                { floor: 12, mid: 60,  ceiling: 110 },
    accuracy_pct:       { floor: 35, mid: 65,  ceiling: 95 },
    clean_contact_rate: { floor: 30, mid: 60,  ceiling: 92 },
    combos_per_min:     { floor: 1,  mid: 6,   ceiling: 14 },
    avg_combo_length:   { floor: 1.5, mid: 3.5, ceiling: 6 },
    defense_slips:      { floor: 0, mid: 0, ceiling: 0 },
    defense_guard_drops:{ floor: 0, mid: 0, ceiling: 0 },
  },
  sparring: {
    ppm:                { floor: 8,   mid: 32,  ceiling: 65 },
    accuracy_pct:       { floor: 10,  mid: 38,  ceiling: 65 },
    clean_contact_rate: { floor: 10,  mid: 35,  ceiling: 70 },
    combos_per_min:     { floor: 0.5, mid: 3,   ceiling: 6 },
    avg_combo_length:   { floor: 1.2, mid: 2.5, ceiling: 4 },
    defense_slips:      { floor: 0,   mid: 7,   ceiling: 18 },
    defense_guard_drops:{ floor: 10,  mid: 4,   ceiling: 0 },
    opponent_landed:    { floor: 25,  mid: 12,  ceiling: 3 },  // inverted: fewer = better
    counters_thrown:    { floor: 0,   mid: 5,   ceiling: 12 },
  },
  padwork: {
    ppm:                { floor: 15, mid: 45,  ceiling: 85 },
    accuracy_pct:       { floor: 45, mid: 75,  ceiling: 98 },
    clean_contact_rate: { floor: 40, mid: 65,  ceiling: 90 },
    combos_per_min:     { floor: 2,  mid: 6,   ceiling: 11 },
    avg_combo_length:   { floor: 2,  mid: 3.5, ceiling: 5.5 },
    defense_slips:      { floor: 0,  mid: 3,   ceiling: 10 },
    defense_guard_drops:{ floor: 8,  mid: 3,   ceiling: 0 },
  },
};

// =============================================================================
// 3-GROUP WEIGHTS & SUB-METRIC WEIGHTS
// =============================================================================

export const GROUP_WEIGHTS = {
  offense: 0.35,
  defense: 0.35,
  conditioning: 0.30,
} as const;

/** Per-round-type group weights — padwork/bag defense is minimal since there's no opponent */
export const ROUND_TYPE_GROUP_WEIGHTS: Record<RoundType, { offense: number; defense: number; conditioning: number }> = {
  sparring:  { offense: 0.35, defense: 0.35, conditioning: 0.30 },
  padwork:   { offense: 0.45, defense: 0.10, conditioning: 0.45 },
  bag:       { offense: 0.45, defense: 0.05, conditioning: 0.50 },
};

export const SUB_METRIC_WEIGHTS = {
  offense: { accuracy: 0.55, comboDepth: 0.45 },
  defense: { headMovement: 0.55, footwork: 0.45 },
  conditioning: { endurance: 0.55, workRate: 0.45 },
} as const;

/** Bag work offense weights — output (volume/rhythm) matters more than combo depth */
export const BAG_OFFENSE_WEIGHTS = { accuracy: 0.75, comboDepth: 0.25 } as const;

// =============================================================================
// PER-SUB-METRIC CREDIBILITY MULTIPLIERS
// =============================================================================

export type SubMetricKey = keyof DetailedBreakdown;

// Credibility only applies to defense sub-metrics (headMovement, footwork) where
// round type genuinely limits measurement quality. Offense & conditioning sub-metrics
// show actual performance — no discount, so a good pad session shows good scores.
export const SUB_METRIC_CREDIBILITY: Record<RoundType, Record<SubMetricKey, number>> = {
  bag: {
    accuracy: 1.0,
    comboDepth: 1.0,
    headMovement: 0.3,
    footwork: 0.7,
    endurance: 1.0,
    workRate: 1.0,
  },
  padwork: {
    accuracy: 1.0,
    comboDepth: 1.0,
    headMovement: 0.65,  // now scored from video (guard, slips, guard drops) — not full 1.0 since pad holder may not throw
    footwork: 0.7,
    endurance: 1.0,
    workRate: 1.0,
  },
  sparring: {
    accuracy: 1.0,
    comboDepth: 1.0,
    headMovement: 1.0,
    footwork: 1.0,
    endurance: 1.0,
    workRate: 1.0,
  },
};

// =============================================================================
// LEGACY CREDIBILITY & WEIGHTS — kept for old data backward compat
// =============================================================================

export const RATING_WEIGHTS: Record<keyof RatingBreakdown, number> = {
  accuracy: 0.30,
  defense: 0.25,
  volumeControl: 0.15,
  conditioningStability: 0.15,
  comboDepth: 0.15,
};

export const CREDIBILITY: Record<RoundType, Record<keyof RatingBreakdown, number>> = {
  sparring: {
    accuracy: 1.0,
    defense: 1.0,
    volumeControl: 0.85,
    conditioningStability: 0.9,
    comboDepth: 0.85,
  },
  padwork: {
    accuracy: 0.65,
    defense: 0.6,
    volumeControl: 0.9,
    conditioningStability: 0.95,
    comboDepth: 1.0,
  },
  bag: {
    accuracy: 0.5,
    defense: 0.5,
    volumeControl: 1.0,
    conditioningStability: 1.0,
    comboDepth: 0.9,
  },
};

// =============================================================================
// TRAINING MODE → TARGETED GROUPS
// =============================================================================

export const TRAINING_TARGETS: Record<TrainingMode, {
  primary: keyof GroupBreakdown;
  secondary: keyof GroupBreakdown;
  description: string;
}> = {
  combo:    { primary: 'offense',      secondary: 'offense',       description: 'Builds offense through called combo sequences and punch precision' },
  tempo:    { primary: 'conditioning', secondary: 'conditioning',  description: 'Builds conditioning through sustained pace work and endurance' },
  defense:  { primary: 'defense',      secondary: 'defense',       description: 'Builds defensive reflexes, guard discipline, and footwork' },
  cardio:   { primary: 'conditioning', secondary: 'conditioning',  description: 'Builds cardio conditioning through external cardio activities' },
  sparring: { primary: 'defense',      secondary: 'offense',       description: 'Builds both defense and offense through attack/defend/counter cycles' },
};

// =============================================================================
// PER-ROUND-TYPE RATING SCALE
// =============================================================================
// Padwork and bag scores are scaled down because solo/structured drills
// can't fully assess fighting ability. Sub-metrics stay accurate (0-99),
// only the overall round rating is scaled.

export const ROUND_TYPE_RATING_SCALE: Record<RoundType, number> = {
  sparring: 10,     // max ~990 (full fight simulation)
  padwork: 7.6,     // max ~750 (structured but no real opponent)
  bag: 7.1,         // max ~700 (solo work)
};

// =============================================================================
// GLOBAL POWER COMPRESSION
// =============================================================================

export function compressScore(raw: number, roundType?: RoundType, group?: 'offense' | 'defense' | 'conditioning'): number {
  // Offense: no compression — Gemini prompt anchors are already strict
  if (group === 'offense') return Math.round(raw);
  // Defense: light compression for sparring (1.05), standard for others
  if (group === 'defense') {
    const exponent = roundType === 'sparring' ? 1.05 : roundType === 'padwork' ? 1.15 : 1.2;
    return Math.round(100 * Math.pow(raw / 100, exponent));
  }
  // Conditioning: light compression for bag/padwork (1.05) where conditioning is the primary focus
  // Standard compression for sparring where conditioning is less dominant
  if (group === 'conditioning') {
    const exponent = roundType === 'sparring' ? 1.15 : 1.05;
    return Math.round(100 * Math.pow(raw / 100, exponent));
  }
  // Ungrouped: standard compression
  const exponent = roundType === 'sparring' ? 1.15 : roundType === 'padwork' ? 1.15 : 1.2;
  return Math.round(100 * Math.pow(raw / 100, exponent));
}

/** Softer compression for bag output only — PPM-based scores are already benchmarked */
function compressOutputScore(raw: number): number {
  return Math.round(100 * Math.pow(raw / 100, 1.1));
}

// =============================================================================
// SCORING CURVES
// =============================================================================

function scoreBenchmark(value: number, benchmark: Benchmark): number {
  const { floor, mid, ceiling } = benchmark;
  if (ceiling <= floor) return 50;
  if (value <= floor) return 0;
  if (value >= ceiling) return 99;
  if (value <= mid) {
    return ((value - floor) / (mid - floor)) * 50;
  }
  return 50 + ((value - mid) / (ceiling - mid)) * 49;
}

function scoreInverted(value: number, benchmark: Benchmark): number {
  const { floor, mid, ceiling } = benchmark;
  if (floor <= ceiling) return 50;
  if (value >= floor) return 0;
  if (value <= ceiling) return 99;
  if (value >= mid) {
    return ((floor - value) / (floor - mid)) * 50;
  }
  return 50 + ((mid - value) / (mid - ceiling)) * 49;
}

// =============================================================================
// SUB-METRIC SCORING FUNCTIONS
// =============================================================================

function scoreAccuracy(analysis: AnalysisResult, type: RoundType): number {
  const b = BENCHMARKS[type];
  const accScore = scoreBenchmark(analysis.accuracy_pct, b.accuracy_pct);
  const contactScore = scoreBenchmark(analysis.clean_contact_rate, b.clean_contact_rate);
  return Math.round(accScore * 0.6 + contactScore * 0.4);
}

/**
 * Derive stabilized sparring scores from countable metrics + raw Gemini scores (50/50 blend).
 * This dramatically reduces run-to-run variance by anchoring volatile subjective scores
 * to stable countable/observable metrics.
 */
function deriveSparringScores(analysis: AnalysisResult) {
  const b = BENCHMARKS.sparring;

  // Derived timing: counters + accuracy + combos
  const counterScore = scoreBenchmark(analysis.counters_thrown || 0, b.counters_thrown!);
  const accScore = scoreBenchmark(analysis.accuracy_pct, b.accuracy_pct);
  const durationMin = analysis.fatigue_curve && analysis.fatigue_curve.length > 0
    ? (analysis.fatigue_curve.length * 15) / 60
    : analysis.punches_per_minute > 0
      ? analysis.punch_count / analysis.punches_per_minute
      : 2;
  const comboRate = durationMin > 0 ? analysis.combo_count / durationMin : 0;
  const comboScore = scoreBenchmark(comboRate, b.combos_per_min);
  const derivedTiming = counterScore * 0.40 + accScore * 0.35 + comboScore * 0.25;
  const stabilizedTiming = Math.round((analysis.timing_score ?? 50) * 0.5 + derivedTiming * 0.5);

  // Derived pressure: forward movement + PPM + power shots
  const ppmScore = scoreBenchmark(analysis.punches_per_minute, b.ppm);
  const powerRatio = analysis.punch_count > 0
    ? (analysis.power_shots_landed || 0) / analysis.punch_count
    : 0;
  const powerScore = Math.min(99, powerRatio * 200);
  const forwardScore = analysis.forward_time_pct ?? 50;
  const derivedPressure = forwardScore * 0.35 + ppmScore * 0.35 + powerScore * 0.30;
  const stabilizedPressure = Math.round((analysis.pressure_score ?? 50) * 0.5 + derivedPressure * 0.5);

  // Derived generalship: center ring + round winner + pressure
  const centerScore = analysis.center_ring_pct ?? 50;
  const winnerBonus = analysis.round_winner === 'selected' ? 65
                    : analysis.round_winner === 'draw' ? 50 : 35;
  const derivedGeneralship = centerScore * 0.40 + winnerBonus * 0.30 + stabilizedPressure * 0.30;
  const stabilizedGeneralship = Math.round((analysis.ring_generalship_score ?? 50) * 0.5 + derivedGeneralship * 0.5);

  // Derived defensive responsibility: opponent landed (inverted) + slips + guard drops
  const oppLanded = scoreInverted(analysis.opponent_landed_clean || 0, b.opponent_landed!);
  const slipScore = scoreBenchmark(analysis.defense_slips || 0, b.defense_slips);
  const guardScore = scoreInverted(analysis.defense_guard_drops || 0, b.defense_guard_drops);
  const derivedDefResp = oppLanded * 0.40 + slipScore * 0.35 + guardScore * 0.25;
  const stabilizedDefResp = Math.round((analysis.defensive_responsibility ?? 50) * 0.5 + derivedDefResp * 0.5);

  return { stabilizedTiming, stabilizedPressure, stabilizedGeneralship, stabilizedDefResp };
}

/**
 * Effective Aggression scoring for sparring — uses stabilized scores.
 * Replaces accuracy in the offense group.
 */
function scoreAggression(analysis: AnalysisResult): number {
  const derived = deriveSparringScores(analysis);
  const b = BENCHMARKS.sparring;
  const contactScore = scoreBenchmark(analysis.clean_contact_rate, b.clean_contact_rate);
  return Math.round(derived.stabilizedPressure * 0.40 + derived.stabilizedTiming * 0.30 + contactScore * 0.30);
}

/**
 * Output scoring for bag work — replaces accuracy in the offense group.
 * Bag work is about volume, rhythm, and sustained work rate, not target accuracy.
 * 1. PPM vs benchmark (50%) — how fast you're working
 * 2. Volume consistency (25%) — steady output throughout the round (low fatigue drop)
 * 3. Total work (25%) — punch count scaled by duration
 */
function scoreOutput(analysis: AnalysisResult): number {
  const b = BENCHMARKS.bag;

  // Part 1: PPM score (50%)
  const ppmScore = scoreBenchmark(analysis.punches_per_minute, b.ppm);

  // Part 2: Volume consistency (25%) — steady output during active work
  // Filter out dead intervals (< 5 PPM) so rest periods in a longer video
  // don't destroy the consistency score for an otherwise strong session.
  let consistency = 60; // baseline
  if (analysis.fatigue_curve && analysis.fatigue_curve.length >= 3) {
    const activeCurve = analysis.fatigue_curve.filter(v => v >= 5);
    if (activeCurve.length >= 2) {
      const avg = activeCurve.reduce((a, v) => a + v, 0) / activeCurve.length;
      if (avg > 0) {
        const variance = activeCurve.reduce((a, v) => a + Math.pow(v - avg, 2), 0) / activeCurve.length;
        const cv = Math.sqrt(variance) / avg;
        // cv of 0 = perfect (99), cv of 0.6+ = poor (0)
        consistency = Math.max(0, Math.min(99, Math.round(99 * (1 - cv * 1.5))));
      }
    }
  } else if (analysis.fatigue_drop_pct != null) {
    consistency = Math.max(0, Math.min(99, Math.round(99 - analysis.fatigue_drop_pct * 1.5)));
  }

  // Part 3: Total work (25%) — punch count scored against active working time
  // Use fatigue_curve length for duration when available (avoids circular PPM dependency)
  const activeDurationMin = analysis.fatigue_curve && analysis.fatigue_curve.length >= 2
    ? (analysis.fatigue_curve.length * 15) / 60
    : analysis.punches_per_minute > 0
      ? analysis.punch_count / analysis.punches_per_minute
      : 2;
  const expectedPunchesAtMid = activeDurationMin * b.ppm.mid;
  const expectedPunchesAtCeiling = activeDurationMin * b.ppm.ceiling;
  const expectedPunchesAtFloor = activeDurationMin * b.ppm.floor;
  const totalWork = scoreBenchmark(
    analysis.punch_count,
    { floor: expectedPunchesAtFloor, mid: expectedPunchesAtMid, ceiling: expectedPunchesAtCeiling },
  );

  return Math.round(ppmScore * 0.40 + consistency * 0.30 + totalWork * 0.30);
}

function scoreComboDepth(analysis: AnalysisResult, type: RoundType, durationMinutes: number): number {
  const b = BENCHMARKS[type];
  const combosPerMin = durationMinutes > 0
    ? analysis.combo_count / durationMinutes
    : analysis.combo_count;

  const rateScore = scoreBenchmark(combosPerMin, b.combos_per_min);
  const lengthScore = scoreBenchmark(analysis.avg_combo_length, b.avg_combo_length);

  return Math.round(rateScore * 0.4 + lengthScore * 0.6);
}

/**
 * Head Movement & Guard scoring:
 * - Sparring: slips + guard drops from video (50/50)
 * - Padwork: defensive_responsibility + slips + guard drops (pad holders often throw)
 * - Bag: defense drill rating fallback (genuinely can't evaluate)
 */
function scoreHeadMovement(analysis: AnalysisResult, type: RoundType, defenseDrillRating?: number): number {
  if (type === 'sparring') {
    const b = BENCHMARKS[type];
    const slipScore = scoreBenchmark(analysis.defense_slips || 0, b.defense_slips);
    const guardScore = scoreInverted(analysis.defense_guard_drops || 0, b.defense_guard_drops);
    return Math.round(slipScore * 0.5 + guardScore * 0.5);
  }

  if (type === 'padwork') {
    // Padwork: use actual video data — defensive_responsibility is the primary signal,
    // with slips as bonus and guard drops as penalty (pad holders often throw punches).
    const defResp = analysis.defensive_responsibility ?? 50;
    const slips = analysis.defense_slips;
    const guardDrops = analysis.defense_guard_drops;
    const b = BENCHMARKS.padwork;

    // If we have slip/guard data from video, blend with defensive responsibility
    if (slips != null && guardDrops != null) {
      const slipScore = scoreBenchmark(slips, b.defense_slips);
      const guardScore = scoreInverted(guardDrops, b.defense_guard_drops);
      // 50% defensive responsibility + 25% slips + 25% guard discipline
      return Math.round(defResp * 0.50 + slipScore * 0.25 + guardScore * 0.25);
    }

    // Fallback: just defensive responsibility
    return defResp;
  }

  // Bag: use defense drill rating (genuinely can't evaluate)
  return defenseDrillRating ?? 50;
}

/**
 * Footwork scoring: footwork_score from video for all types
 */
function scoreFootwork(analysis: AnalysisResult): number {
  return analysis.footwork_score ?? 0;
}

/**
 * Endurance scoring (per-round conditioning):
 * 1. Sustained Intensity (40%) — average PPM vs type ceiling
 * 2. Fatigue Resistance (35%) — first-third vs last-third drop
 * 3. Late-Round Output (25%) — final 30s PPM vs ceiling
 */
function scoreEndurance(analysis: AnalysisResult, type: RoundType): number {
  const ppmCeiling = BENCHMARKS[type].ppm.ceiling;

  // Part 1: Sustained Intensity
  const sustainedIntensity = ppmCeiling > 0
    ? Math.min(99, (analysis.punches_per_minute / ppmCeiling) * 100)
    : 50;

  // Part 2: Fatigue Resistance
  let fatigueResistance = 50;
  if (analysis.fatigue_curve && analysis.fatigue_curve.length >= 3) {
    const curve = analysis.fatigue_curve;
    const thirdLen = Math.max(1, Math.floor(curve.length / 3));
    const firstThird = curve.slice(0, thirdLen);
    const lastThird = curve.slice(curve.length - thirdLen);
    const firstThirdAvg = firstThird.reduce((a, b) => a + b, 0) / firstThird.length;
    const lastThirdAvg = lastThird.reduce((a, b) => a + b, 0) / lastThird.length;
    if (firstThirdAvg > 0) {
      const dropPct = Math.max(0, (firstThirdAvg - lastThirdAvg) / firstThirdAvg * 100);
      // 1.5x multiplier: scores reach 0 at ~67% drop (catastrophic) instead of 50%.
      // This ensures beginners improving from 70%→50% drop see visible progress
      // rather than both being stuck at 0.
      fatigueResistance = Math.max(0, 100 - dropPct * 1.5);
    } else {
      fatigueResistance = 0;
    }
  }

  // Part 3: Late-Round Output
  let lateRoundOutput = 50;
  if (analysis.fatigue_curve && analysis.fatigue_curve.length >= 2) {
    const curve = analysis.fatigue_curve;
    const lastTwoIntervals = curve.slice(-2);
    const lateAvgPPM = lastTwoIntervals.reduce((a, b) => a + b, 0) / lastTwoIntervals.length;
    lateRoundOutput = ppmCeiling > 0
      ? Math.min(99, (lateAvgPPM / ppmCeiling) * 100)
      : 50;
  }

  // Sparring: favor fatigue resistance over raw PPM volume (tactical fighters throw less)
  // Bag/padwork: sustained intensity matters more (volume-oriented work)
  if (type === 'sparring') {
    return Math.round(
      sustainedIntensity * 0.25 +
      fatigueResistance * 0.50 +
      lateRoundOutput * 0.25
    );
  }
  // Bag/padwork: favor curve-shape metrics over raw PPM volume
  return Math.round(
    sustainedIntensity * 0.30 +
    fatigueResistance * 0.45 +
    lateRoundOutput * 0.25
  );
}

/**
 * Work Rate scoring (output consistency & active engagement):
 * 1. Output Consistency (55%) — CV of active intervals (lower = more consistent)
 * 2. Active Interval Rate (45%) — percentage of intervals above activity threshold
 *
 * Sparring uses a lower activity threshold (3 PPM) since natural pauses are common.
 */
function scoreWorkRate(analysis: AnalysisResult, type: RoundType): number {
  const activityThreshold = type === 'sparring' ? 3 : 5;

  if (analysis.fatigue_curve && analysis.fatigue_curve.length >= 3) {
    const curve = analysis.fatigue_curve;

    // Filter to active intervals
    const activeCurve = curve.filter(v => v >= activityThreshold);

    // Part 1: Output Consistency (55%) — CV of active intervals
    let consistency = 50;
    if (activeCurve.length >= 2) {
      const avg = activeCurve.reduce((a, v) => a + v, 0) / activeCurve.length;
      if (avg > 0) {
        const variance = activeCurve.reduce((a, v) => a + Math.pow(v - avg, 2), 0) / activeCurve.length;
        const cv = Math.sqrt(variance) / avg;
        // CV of 0 = perfect (99), CV of 0.6+ = poor (0)
        consistency = Math.max(0, Math.min(99, Math.round(99 * (1 - cv / 0.6))));
      }
    }

    // Part 2: Active Interval Rate (45%) — % of total intervals above threshold
    const activeRate = curve.length > 0
      ? Math.max(0, Math.min(99, Math.round((activeCurve.length / curve.length) * 99)))
      : 50;

    return Math.round(consistency * 0.55 + activeRate * 0.45);
  }

  // Fallback: use fatigue_drop_pct as rough proxy
  if (analysis.fatigue_drop_pct != null) {
    return Math.max(0, Math.min(99, Math.round(100 - analysis.fatigue_drop_pct)));
  }

  return 50;
}

// =============================================================================
// NEW 3-GROUP BREAKDOWN CALCULATOR
// =============================================================================

/**
 * Calculate the per-round 3-group breakdown.
 * Each sub-metric: benchmark → compress → credibility
 * Group score = weighted average of sub-metrics
 * Rating = weighted sum of groups × 10
 */
export function calculateGroupBreakdown(
  analysis: AnalysisResult,
  type: RoundType,
  defenseDrillRating?: number,
): RoundRatingBreakdown {
  const cred = SUB_METRIC_CREDIBILITY[type];
  const hasQualitative = analysis.shot_selection_score != null;

  let accuracy: number;
  let comboDepth: number;
  let headMovement: number;
  let footwork: number;
  let endurance: number;
  let workRate: number;

  const clamp99 = (v: number) => Math.min(99, Math.max(0, v));

  if (hasQualitative) {
    // --- Qualitative scoring: Gemini provides direct 0-100 assessments ---
    accuracy = Math.round(compressScore(clamp99(analysis.shot_selection_score!), type, 'offense'));
    comboDepth = Math.round(compressScore(clamp99(analysis.combination_quality_score ?? 50), type, 'offense'));
    headMovement = Math.round(compressScore(clamp99(analysis.defensive_awareness_score ?? 50), type, 'defense') * cred.headMovement);
    footwork = Math.round(compressScore(clamp99(analysis.footwork_score ?? 0), type, 'defense') * cred.footwork);
    endurance = Math.round(compressScore(clamp99(analysis.sustained_intensity_score ?? 50), type, 'conditioning'));
    workRate = Math.round(compressScore(clamp99(analysis.activity_level_score ?? 50), type, 'conditioning'));
  } else {
    // --- Fallback: old counting-based scoring for existing analysis data ---
    const durationMinutes = analysis.fatigue_curve && analysis.fatigue_curve.length > 0
      ? (analysis.fatigue_curve.length * 15) / 60
      : analysis.punches_per_minute > 0
        ? analysis.punch_count / analysis.punches_per_minute
        : 2;

    accuracy = type === 'bag'
      ? Math.round(compressOutputScore(scoreOutput(analysis)))
      : type === 'sparring'
        ? Math.round(compressScore(scoreAggression(analysis), type))
        : Math.round(compressScore(scoreAccuracy(analysis, type), type));
    comboDepth = Math.round(compressScore(scoreComboDepth(analysis, type, durationMinutes), type));
    headMovement = Math.round(compressScore(scoreHeadMovement(analysis, type, defenseDrillRating), type) * cred.headMovement);
    footwork = Math.round(compressScore(scoreFootwork(analysis), type) * cred.footwork);
    endurance = Math.round(compressScore(scoreEndurance(analysis, type), type));
    workRate = Math.round(compressScore(scoreWorkRate(analysis, type), type));

    // Activity-based score floors (counting system only)
    const activeIntervals = (analysis.fatigue_curve || []).filter((v: number) => v >= 5).length;
    if (activeIntervals >= 4) {
      accuracy = Math.max(15, accuracy);
      comboDepth = Math.max(10, comboDepth);
      endurance = Math.max(15, endurance);
      workRate = Math.max(15, workRate);
    }
  }

  // Offense group scoring
  const offWeights = type === 'bag' ? BAG_OFFENSE_WEIGHTS : SUB_METRIC_WEIGHTS.offense;
  let offenseBase = Math.round(
    accuracy * offWeights.accuracy +
    comboDepth * offWeights.comboDepth
  );

  // For old counting data: timing_score blends into offense for bag/padwork
  // For qualitative data: timing is already captured in shot_selection_score
  if (!hasQualitative && type !== 'sparring' && analysis.timing_score != null) {
    offenseBase = Math.round(offenseBase * 0.85 + analysis.timing_score * 0.15);
  }

  // Defense blending
  if (type === 'sparring') {
    if (hasQualitative) {
      // Qualitative: defensive_awareness already captures guard/head movement
      // Still blend footwork with ring generalship for sparring context
      const derived = deriveSparringScores(analysis);
      footwork = Math.round(footwork * 0.6 + derived.stabilizedGeneralship * 0.4);
    } else {
      const derived = deriveSparringScores(analysis);
      headMovement = Math.round(headMovement * 0.7 + derived.stabilizedDefResp * 0.3);
      footwork = Math.round(footwork * 0.6 + derived.stabilizedGeneralship * 0.4);
    }
  } else if (!hasQualitative) {
    if (analysis.defensive_responsibility != null) {
      headMovement = Math.round(headMovement * 0.7 + analysis.defensive_responsibility * 0.3);
    }
  }

  const detail: DetailedBreakdown = { accuracy, comboDepth, headMovement, footwork, endurance, workRate };

  // Group scores = weighted averages of sub-metrics
  const offense = offenseBase;

  const defense = Math.round(
    headMovement * SUB_METRIC_WEIGHTS.defense.headMovement +
    footwork * SUB_METRIC_WEIGHTS.defense.footwork
  );

  const conditioning = Math.round(
    endurance * SUB_METRIC_WEIGHTS.conditioning.endurance +
    workRate * SUB_METRIC_WEIGHTS.conditioning.workRate
  );

  const groups: GroupBreakdown = {
    offense: Math.min(99, offense),
    defense: Math.min(99, defense),
    conditioning: Math.min(99, conditioning),
  };

  // Round-winner bounds checking for sparring
  if (type === 'sparring' && analysis.round_winner === 'selected') {
    groups.offense = Math.max(groups.offense, 30);
    groups.defense = Math.max(groups.defense, 25);
  }
  if (type === 'sparring' && analysis.round_winner === 'opponent' && analysis.round_score === '10-8') {
    groups.offense = Math.min(groups.offense, 55);
  }

  // Rating = per-round-type weighted sum × type-specific scale
  // Scale ensures padwork maxes ~750, bag ~700, sparring ~990.
  // Padwork/bag: defense has minimal influence (0.10/0.05), offense/conditioning carry the score.
  // Sparring: balanced weights (0.35/0.35/0.30).
  const w = ROUND_TYPE_GROUP_WEIGHTS[type];
  const scale = ROUND_TYPE_RATING_SCALE[type];
  const rating = Math.min(Math.max(Math.round(
    (groups.offense * w.offense +
     groups.defense * w.defense +
     groups.conditioning * w.conditioning) * scale
  ), 0), 1000);

  return { groups, detail: capBreakdown({ groups, detail, rating }).detail, rating };
}

// =============================================================================
// BACKWARD COMPATIBILITY HELPERS
// =============================================================================

/** Check if a breakdown is new format (has 'groups' key) */
export function isNewBreakdown(b: any): b is RoundRatingBreakdown {
  return b != null && typeof b === 'object' && 'groups' in b;
}

/** Map old 5-metric breakdown → new 3-group format (approximate).
 *  Handles old field name aliases (volume, conditioning, comboFlow) from legacy DB data. */
export function migrateOldBreakdown(old: RatingBreakdown): RoundRatingBreakdown {
  const o = old as any;
  const acc = o.accuracy ?? 50;
  const def = o.defense ?? 50;
  const vol = o.volumeControl ?? o.volume ?? 50;
  const cond = o.conditioningStability ?? o.conditioning ?? 50;
  const combo = o.comboDepth ?? o.comboFlow ?? 50;

  const offense = Math.round(acc * 0.55 + combo * 0.45);
  const defense = def;
  const conditioning = Math.round(cond * 0.6 + vol * 0.4);

  return {
    groups: { offense, defense, conditioning },
    detail: {
      accuracy: acc,
      comboDepth: combo,
      headMovement: def,
      footwork: def,
      endurance: cond,
      workRate: cond,
    },
    rating: Math.min(Math.max(Math.round(
      (offense * GROUP_WEIGHTS.offense +
       defense * GROUP_WEIGHTS.defense +
       conditioning * GROUP_WEIGHTS.conditioning) * 10
    ), 0), 1000),
  };
}

/** Cap a value at 99 */
function cap99(v: number): number {
  return Math.min(99, v);
}

/** Clamp all scores in a breakdown to 99 max (handles old stored data with 100s) */
function capBreakdown(b: RoundRatingBreakdown): RoundRatingBreakdown {
  return {
    groups: {
      offense: cap99(b.groups.offense),
      defense: cap99(b.groups.defense),
      conditioning: cap99(b.groups.conditioning),
    },
    detail: {
      accuracy: cap99(b.detail.accuracy),
      comboDepth: cap99(b.detail.comboDepth),
      headMovement: cap99(b.detail.headMovement),
      footwork: cap99(b.detail.footwork),
      endurance: cap99(b.detail.endurance),
      workRate: cap99(b.detail.workRate ?? b.detail.endurance),
    },
    rating: b.rating,
  };
}

/** Normalize any breakdown format to new RoundRatingBreakdown */
export function normalizeBreakdown(b: RatingBreakdown | RoundRatingBreakdown | null): RoundRatingBreakdown | null {
  if (b == null) return null;
  if (isNewBreakdown(b)) return capBreakdown(b);
  return capBreakdown(migrateOldBreakdown(b as RatingBreakdown));
}

// =============================================================================
// LEGACY SCORING — kept for reading old data
// =============================================================================

/** @deprecated Use calculateGroupBreakdown instead */
export function calculateBreakdownForType(analysis: AnalysisResult, type: RoundType): RatingBreakdown {
  const durationMinutes = analysis.fatigue_curve && analysis.fatigue_curve.length > 0
    ? (analysis.fatigue_curve.length * 15) / 60
    : analysis.punches_per_minute > 0
      ? analysis.punch_count / analysis.punches_per_minute
      : 2;

  const cred = CREDIBILITY[type];
  const rawAccuracy = scoreAccuracy(analysis, type);
  const rawVolume = Math.round(scoreBenchmark(analysis.punches_per_minute, BENCHMARKS[type].ppm));
  const rawConditioning = scoreEndurance(analysis, type);
  const rawCombo = scoreComboDepth(analysis, type, durationMinutes);

  // Old defense scoring (combined head movement + footwork)
  const footworkVal = analysis.footwork_score ?? 0;
  let rawDefense: number;
  if (type === 'sparring') {
    const b = BENCHMARKS[type];
    const slipScore = scoreBenchmark(analysis.defense_slips || 0, b.defense_slips);
    const guardScore = scoreInverted(analysis.defense_guard_drops || 0, b.defense_guard_drops);
    const traditionalDefense = slipScore * 0.5 + guardScore * 0.5;
    rawDefense = Math.round(traditionalDefense * 0.5 + footworkVal * 0.5);
  } else {
    rawDefense = Math.round(footworkVal);
  }

  return {
    accuracy: Math.round(compressScore(rawAccuracy) * cred.accuracy),
    defense: Math.round(compressScore(rawDefense) * cred.defense),
    volumeControl: Math.round(compressScore(rawVolume) * cred.volumeControl),
    conditioningStability: Math.round(compressScore(rawConditioning) * cred.conditioningStability),
    comboDepth: Math.round(compressScore(rawCombo) * cred.comboDepth),
  };
}

/** @deprecated Use calculateGroupBreakdown().rating instead */
export function calculateRatingForType(breakdown: RatingBreakdown, _type: RoundType): number {
  const raw =
    breakdown.accuracy * RATING_WEIGHTS.accuracy +
    breakdown.defense * RATING_WEIGHTS.defense +
    breakdown.volumeControl * RATING_WEIGHTS.volumeControl +
    breakdown.conditioningStability * RATING_WEIGHTS.conditioningStability +
    breakdown.comboDepth * RATING_WEIGHTS.comboDepth;

  return Math.min(Math.max(Math.round(raw * 10), 0), 1000);
}

/** Get the universal weight table */
export function getWeights() {
  return GROUP_WEIGHTS;
}

/** Get which group a training mode targets */
export function getTrainingTargets(mode: TrainingMode) {
  return TRAINING_TARGETS[mode];
}

/** Grade label for a 0-100 metric score */
export type MetricGrade = 'Excellent' | 'Good' | 'Average' | 'Needs Work' | 'Poor';

export function getMetricGrade(score: number): MetricGrade {
  if (score >= 80) return 'Excellent';
  if (score >= 65) return 'Good';
  if (score >= 45) return 'Average';
  if (score >= 25) return 'Needs Work';
  return 'Poor';
}

/** Human-readable labels for groups */
export const GROUP_LABELS: Record<keyof GroupBreakdown, string> = {
  offense: 'Offense',
  defense: 'Defense',
  conditioning: 'Conditioning',
};

/** Human-readable labels for sub-metrics */
export const DETAIL_LABELS: Record<keyof DetailedBreakdown, string> = {
  accuracy: 'Shot Selection',
  comboDepth: 'Combo Quality',
  headMovement: 'Defensive Awareness',
  footwork: 'Footwork & Positioning',
  endurance: 'Sustained Intensity',
  workRate: 'Activity Level',
};

/** Type-aware detail labels */
export function getDetailLabel(key: keyof DetailedBreakdown, _roundType?: RoundType): string {
  return DETAIL_LABELS[key];
}

// =============================================================================
// IMPROVEMENT TIPS
// =============================================================================

export interface ImprovementTip {
  group: 'offense' | 'defense' | 'conditioning';
  tip: string;
  priority: number; // lower score = higher priority
}

export function getImprovementTips(
  breakdown: RoundRatingBreakdown,
  roundType?: RoundType,
  trainingMode?: TrainingMode,
): ImprovementTip[] {
  const tips: ImprovementTip[] = [];
  const d = breakdown.detail;
  const g = breakdown.groups;

  // When called from a training session, only show tips relevant to that mode
  const relevantGroups: Set<string> | null = trainingMode ? ({
    combo: new Set(['offense']),
    tempo: new Set(['conditioning']),
    defense: new Set(['defense']),
    cardio: new Set(['conditioning']),
    sparring: null, // all groups relevant
  }[trainingMode]) : null;

  const isRelevant = (group: string) => !relevantGroups || relevantGroups.has(group);

  // Offense sub-metrics
  if (isRelevant('offense')) {
    if (d.accuracy < 50) {
      tips.push({
        group: 'offense',
        tip: 'Sharpen your shot selection — throw with more purpose and vary your attacks instead of repeating the same punches.',
        priority: d.accuracy,
      });
    } else if (d.accuracy >= 70) {
      tips.push({
        group: 'offense',
        tip: 'Set traps with feints before committing — draw reactions, then counter with precision shots.',
        priority: 100 + d.accuracy,
      });
    }

    if (d.comboDepth < 50) {
      tips.push({
        group: 'offense',
        tip: 'Work on combination flow — practice 3-4 punch sequences with varied endings until they feel natural.',
        priority: d.comboDepth,
      });
    } else if (d.comboDepth >= 70) {
      tips.push({
        group: 'offense',
        tip: 'Add body-head level changes mid-combo — go downstairs then come back up to open new angles.',
        priority: 100 + d.comboDepth,
      });
    }
  }

  // Defense sub-metrics
  if (isRelevant('defense')) {
    if (d.headMovement < 50) {
      tips.push({
        group: 'defense',
        tip: 'Build defensive awareness — focus on keeping your guard up and head off the centerline between punches.',
        priority: d.headMovement,
      });
    } else if (d.headMovement >= 70) {
      tips.push({
        group: 'defense',
        tip: 'Counter immediately after slipping — make your opponent pay every time they miss.',
        priority: 100 + d.headMovement,
      });
    }

    if (d.footwork < 50) {
      tips.push({
        group: 'defense',
        tip: 'Improve your footwork — focus on staying balanced and cutting angles after combinations.',
        priority: d.footwork,
      });
    } else if (d.footwork >= 70) {
      tips.push({
        group: 'defense',
        tip: 'Pivot off your combinations instead of stepping straight back — create angles to counter from.',
        priority: 100 + d.footwork,
      });
    }
  }

  // Conditioning sub-metrics
  if (isRelevant('conditioning')) {
    if (d.endurance < 50) {
      tips.push({
        group: 'conditioning',
        tip: 'Build sustained intensity — focus on maintaining output and sharpness through the full round without fading.',
        priority: d.endurance,
      });
    } else if (d.endurance >= 70) {
      tips.push({
        group: 'conditioning',
        tip: 'Push your pace in the final 30 seconds — finish rounds stronger than you start them.',
        priority: 100 + d.endurance,
      });
    }

    if (d.workRate < 50) {
      tips.push({
        group: 'conditioning',
        tip: 'Stay active throughout the round — minimize idle time between combinations. Tempo Rounds build sustained work habits.',
        priority: d.workRate,
      });
    } else if (d.workRate >= 70) {
      tips.push({
        group: 'conditioning',
        tip: 'Stay active between combos with movement and feints — eliminate dead time without wasting energy.',
        priority: 100 + d.workRate,
      });
    }
  }

  // Group-level tips for overall weak groups (only if relevant)
  if (isRelevant('offense') && g.offense < 40 && !tips.some(t => t.group === 'offense' && t.priority < 50)) {
    tips.push({
      group: 'offense',
      tip: 'Your overall offense needs attention — dedicate sessions to Guided Combos to build a foundation.',
      priority: g.offense,
    });
  }

  if (isRelevant('defense') && g.defense < 40 && !tips.some(t => t.group === 'defense' && t.priority < 50)) {
    tips.push({
      group: 'defense',
      tip: 'Your overall defense is low — prioritize Defense Drill sessions and focus on keeping your guard up.',
      priority: g.defense,
    });
  }

  if (isRelevant('conditioning') && g.conditioning < 40 && !tips.some(t => t.group === 'conditioning' && t.priority < 50)) {
    tips.push({
      group: 'conditioning',
      tip: 'Your conditioning needs work — add Tempo Rounds and cardio sessions to build stamina.',
      priority: g.conditioning,
    });
  }

  // Sort by priority: weakest areas first, affirmations last
  tips.sort((a, b) => a.priority - b.priority);

  return tips;
}

/** @deprecated Use GROUP_LABELS instead */
export const METRIC_LABELS: Record<keyof RatingBreakdown, string> = {
  accuracy: 'Accuracy',
  defense: 'Defense & Movement',
  volumeControl: 'Volume Control',
  conditioningStability: 'Conditioning',
  comboDepth: 'Combo Depth',
};

/** Identify strengths and weaknesses from 3-group breakdown */
export function getInsights(breakdown: RatingBreakdown | RoundRatingBreakdown): {
  strengths: { metric: string; score: number }[];
  weaknesses: { metric: string; score: number }[];
} {
  let groups: { metric: string; score: number }[];

  if (isNewBreakdown(breakdown)) {
    groups = [
      { metric: 'offense', score: breakdown.groups.offense },
      { metric: 'defense', score: breakdown.groups.defense },
      { metric: 'conditioning', score: breakdown.groups.conditioning },
    ];
  } else {
    const normalized = migrateOldBreakdown(breakdown);
    groups = [
      { metric: 'offense', score: normalized.groups.offense },
      { metric: 'defense', score: normalized.groups.defense },
      { metric: 'conditioning', score: normalized.groups.conditioning },
    ];
  }

  const sorted = [...groups].sort((a, b) => b.score - a.score);

  return {
    strengths: sorted.filter((m) => m.score >= 65).slice(0, 2),
    weaknesses: sorted.filter((m) => m.score < 50).sort((a, b) => a.score - b.score).slice(0, 2),
  };
}

/** Training prescription based on weak groups */
export interface TrainingPrescription {
  drills: { mode: TrainingMode; label: string; count: number }[];
  weakGroups: { group: keyof GroupBreakdown; score: number }[];
  message: string;
}

export function getTrainingPrescription(breakdown: RatingBreakdown | RoundRatingBreakdown): TrainingPrescription {
  const modeMap: Record<keyof GroupBreakdown, TrainingMode> = {
    offense: 'combo',
    defense: 'defense',
    conditioning: 'tempo',
  };

  const modeLabels: Record<TrainingMode, string> = {
    combo: 'Guided Combos',
    tempo: 'Tempo Round',
    defense: 'Defense Drill',
    cardio: 'Cardio',
    sparring: 'AI Sparring',
  };

  let groups: GroupBreakdown;
  if (isNewBreakdown(breakdown)) {
    groups = breakdown.groups;
  } else {
    groups = migrateOldBreakdown(breakdown).groups;
  }

  // Find all weak groups (below 50)
  const weakGroups = (Object.keys(modeMap) as (keyof GroupBreakdown)[])
    .map((key) => ({ group: key, score: groups[key] }))
    .filter((m) => m.score < 50)
    .sort((a, b) => a.score - b.score);

  // If no groups below 50, find the single weakest
  if (weakGroups.length === 0) {
    let weakest: keyof GroupBreakdown = 'offense';
    let weakestScore = 101;
    for (const key of Object.keys(modeMap) as (keyof GroupBreakdown)[]) {
      if (groups[key] < weakestScore) {
        weakest = key;
        weakestScore = groups[key];
      }
    }
    const mode = modeMap[weakest];
    return {
      drills: [{ mode, label: modeLabels[mode], count: 1 }],
      weakGroups: [{ group: weakest, score: weakestScore }],
      message: `Your ${GROUP_LABELS[weakest]} (${weakestScore}/100) could improve. Run a ${modeLabels[mode]} session.`,
    };
  }

  // Tally drill counts by mode
  const drillCounts: Record<TrainingMode, number> = { combo: 0, tempo: 0, defense: 0, cardio: 0, sparring: 0 };
  for (const { group, score } of weakGroups) {
    const mode = modeMap[group];
    drillCounts[mode] += score < 30 ? 2 : 1;
  }

  const drills = (Object.entries(drillCounts) as [TrainingMode, number][])
    .filter(([, count]) => count > 0)
    .map(([mode, count]) => ({ mode, label: modeLabels[mode], count }));

  const drillStr = drills.map((d) => `${d.count}x ${d.label}`).join(', ');
  const weakStr = weakGroups.map((m) => `${GROUP_LABELS[m.group]} ${m.score}`).join(', ');
  const message = `Weak areas: ${weakStr}. Run: ${drillStr}`;

  return { drills, weakGroups, message };
}

/** Simple single-recommendation based on weakest group */
export function getRecommendationForType(breakdown: RatingBreakdown | RoundRatingBreakdown): {
  group: keyof GroupBreakdown;
  score: number;
  mode: TrainingMode;
  message: string;
} {
  const modeMap: Record<keyof GroupBreakdown, TrainingMode> = {
    offense: 'combo',
    defense: 'defense',
    conditioning: 'tempo',
  };

  let groups: GroupBreakdown;
  if (isNewBreakdown(breakdown)) {
    groups = breakdown.groups;
  } else {
    groups = migrateOldBreakdown(breakdown).groups;
  }

  let weakest: keyof GroupBreakdown = 'offense';
  let weakestScore = 101;

  for (const key of Object.keys(modeMap) as (keyof GroupBreakdown)[]) {
    if (groups[key] < weakestScore) {
      weakest = key;
      weakestScore = groups[key];
    }
  }

  const messages: Record<keyof GroupBreakdown, string> = {
    offense: `Your Offense (${weakestScore}/100) needs work. Guided Combos builds accuracy and combo depth.`,
    defense: `Your Defense (${weakestScore}/100) needs attention. Defense Drills or sparring rounds build guard discipline and footwork.`,
    conditioning: `Your Conditioning (${weakestScore}/100) needs work. Tempo Rounds build endurance through sustained output.`,
  };

  return {
    group: weakest,
    score: weakestScore,
    mode: modeMap[weakest],
    message: messages[weakest],
  };
}

/** @deprecated Use getDisplayBreakdown with normalizeBreakdown instead */
export function getDisplayBreakdown(breakdown: RatingBreakdown, roundType: RoundType): RatingBreakdown {
  const cred = CREDIBILITY[roundType];
  return {
    accuracy: cred.accuracy < 1 ? Math.min(99, Math.round(breakdown.accuracy / cred.accuracy)) : breakdown.accuracy,
    defense: cred.defense < 1 ? Math.min(99, Math.round(breakdown.defense / cred.defense)) : breakdown.defense,
    volumeControl: cred.volumeControl < 1 ? Math.min(99, Math.round(breakdown.volumeControl / cred.volumeControl)) : breakdown.volumeControl,
    conditioningStability: cred.conditioningStability < 1 ? Math.min(99, Math.round(breakdown.conditioningStability / cred.conditioningStability)) : breakdown.conditioningStability,
    comboDepth: cred.comboDepth < 1 ? Math.min(99, Math.round(breakdown.comboDepth / cred.comboDepth)) : breakdown.comboDepth,
  };
}
