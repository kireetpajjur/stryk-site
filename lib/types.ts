export type RoundType = 'sparring' | 'bag' | 'padwork';
export type RoundStatus = 'uploading' | 'processing' | 'completed' | 'failed';
export type TrainingMode = 'combo' | 'tempo' | 'defense' | 'cardio' | 'sparring';
export interface SparringAttack {
  id: string;
  callout: string;
  defenseHint: string;
  difficulty: 1 | 2 | 3;
}
export type FighterStance = 'orthodox' | 'southpaw' | 'switch' | 'not_sure';
export type CardioActivityType = 'jump_rope' | 'shadow_boxing' | 'treadmill' | 'running' | 'cycling' | 'burpees' | 'other';
export type SessionState = 'idle' | 'countdown' | 'active' | 'cooldown' | 'processing' | 'results';
export type FighterPosition = 'left' | 'right';

export interface PunchBreakdown {
  jabs: number;
  crosses: number;
  hooks: number;
  uppercuts: number;
  body_shots: number;
}

// --- Legacy flat breakdown (backward compat for old rounds) ---
export interface RatingBreakdown {
  accuracy: number;                // 0-100  Clean contact %, miss rate, combo completion
  defense: number;                 // 0-100  Slips, guard discipline. Baseline 50, improves via sparring + defense drills
  volumeControl: number;           // 0-100  Controlled PPM, sustainable output
  conditioningStability: number;   // 0-100  Output drop-off %, speed decay
  comboDepth: number;              // 0-100  Avg combo length, variation
}

// --- New 3-group rating system ---

export interface GroupBreakdown {
  offense: number;       // 0-100  Accuracy + Combo Depth
  defense: number;       // 0-100  Head Movement & Guard + Footwork
  conditioning: number;  // 0-100  Within-round endurance
}

export interface DetailedBreakdown {
  accuracy: number;      // 0-100  Punch precision + clean contact rate
  comboDepth: number;    // 0-100  Combo frequency, length, flow
  headMovement: number;  // 0-100  Slips/guard (sparring), defense drill rating (bag/pad)
  footwork: number;      // 0-100  Lateral movement, pivots, stance discipline
  endurance: number;     // 0-100  Fatigue curve, sustained intensity, late-round output
  workRate: number;      // 0-100  Output consistency and active engagement
}

export interface RoundRatingBreakdown {
  groups: GroupBreakdown;
  detail: DetailedBreakdown;
  rating: number;        // 0-1000
}

export interface CareerBreakdown extends RoundRatingBreakdown {
  trainingConsistency: number;  // 0-100  Rounds in last 30 days
  crossRoundStamina: number;    // 0-100  Session duration + multi-round bonus
}

export interface FatigueData {
  intervals: number[];   // PPM per 15s interval
  firstHalfPPM: number;
  secondHalfPPM: number;
  dropPercent: number;
}

export interface AnalysisResult {
  punch_count: number;
  punches_per_minute: number;
  accuracy_pct: number;
  combo_count: number;
  avg_combo_length: number;
  fatigue_drop_pct: number;
  fatigue_curve: number[];
  defense_slips: number | null;
  defense_guard_drops: number | null;
  footwork_score: number | null;
  clean_contact_rate: number;
  judge_summary: string;
  punch_breakdown: PunchBreakdown | null;
  ring_generalship_score: number | null;
  timing_score: number | null;
  power_shots_landed: number | null;
  jab_percentage: number | null;
  defensive_responsibility: number | null;
  stance_switches: number | null;
  pressure_score: number | null;
  opponent_landed_clean: number | null;    // sparring: clean shots opponent landed on fighter
  counters_thrown: number | null;          // sparring: punches thrown immediately after a defensive movement
  forward_time_pct: number | null;        // sparring: % of round fighter was moving forward (0-100)
  center_ring_pct: number | null;         // sparring: % of round fighter was in/near ring center (0-100)
  round_tier: string | null;              // sparring: DOMINANT_WIN | COMPETITIVE_WIN | COMPETITIVE_LOSS | CLEARLY_LOST
  round_winner: 'selected' | 'opponent' | 'draw' | null;
  round_score: string | null;
  winner_reasoning: string | null;
  // Qualitative scores (new — present on rounds analyzed after this update)
  shot_selection_score?: number;
  combination_quality_score?: number;
  defensive_awareness_score?: number;
  sustained_intensity_score?: number;
  activity_level_score?: number;
  energy_arc?: string[];
  estimated_volume_tier?: string;
  estimated_punch_mix?: string;
  // Coaching fields
  strengths?: string[];
  improvements?: string[];
  drill_recommendations?: string[];
  key_moments?: { timestamp_seconds: number; description: string }[];
}

export interface Round {
  id: string;
  user_id: string;
  type: RoundType;
  status: RoundStatus;
  video_path: string | null;
  duration_seconds: number | null;
  analysis: AnalysisResult | null;
  rating: number | null;
  rating_breakdown: RatingBreakdown | RoundRatingBreakdown | null;
  training_session_id: string | null;
  fighter_position: FighterPosition | null;
  fighter_description: string | null;
  created_at: string;
}

export interface TrainingSession {
  id: string;
  user_id: string;
  mode: TrainingMode;
  duration_seconds: number;
  difficulty: number;
  round_id: string | null;
  activity_type?: CardioActivityType | null;
  manual_entry?: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  career_rating: number;
  career_breakdown: RatingBreakdown | CareerBreakdown;
  defense_drill_rating: number;
  cardio_conditioning_rating: number;
  combo_offense_rating: number;
  tempo_endurance_rating: number;
  total_rounds: number;
  total_training_sessions: number;
  onboarding_completed: boolean;
  onboarding_experience: string | null;
  onboarding_training_style: string | null;
  onboarding_goal: string | null;
  onboarding_stance: string | null;
  onboarding_frequency: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComboSequence {
  id: string;
  name: string;
  notation: string;   // e.g. "1-2-3"
  callout: string;     // e.g. "jab cross hook"
  difficulty: 1 | 2 | 3;
}

export interface DefensePrompt {
  id: string;
  command: string;     // e.g. "SLIP LEFT"
  color: string;
}

// --- Training-specific scoring (0-100, measures how well user followed AI instructions) ---

export interface TrainingMetric {
  key: string;
  label: string;
  value: number;        // 0-100
  description: string;
}

export interface TrainingScoreBreakdown {
  mode: TrainingMode;
  score: number;           // 0-100
  metrics: TrainingMetric[];
  judgeSummary: string;
}
