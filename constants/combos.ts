import { ComboSequence, DefensePrompt, SparringAttack, FighterStance } from '@/lib/types';

export const COMBOS: ComboSequence[] = [
  // Difficulty 1 — Basic (single punches & simple pairs)
  { id: 'c1',  name: 'Jab',             notation: '1',    callout: 'jab',             difficulty: 1 },
  { id: 'c2',  name: 'Jab Cross',       notation: '1-2',  callout: 'jab cross',       difficulty: 1 },
  { id: 'c3',  name: 'Double Jab',      notation: '1-1',  callout: 'double jab',      difficulty: 1 },
  { id: 'c4',  name: 'Jab Body',        notation: '1b',   callout: 'jab body',        difficulty: 1 },
  { id: 'c15', name: 'Cross',           notation: '2',    callout: 'cross',           difficulty: 1 },
  { id: 'c16', name: 'Lead Hook',       notation: '3',    callout: 'hook',            difficulty: 1 },
  { id: 'c17', name: 'Body Cross',      notation: '2b',   callout: 'body cross',      difficulty: 1 },
  { id: 'c18', name: 'Jab, Jab Body',   notation: '1-1b', callout: 'jab, jab body',   difficulty: 1 },
  { id: 'c19', name: 'Lead Uppercut',   notation: '5',    callout: 'uppercut',        difficulty: 1 },

  // Difficulty 2 — Intermediate (2-3 punch combos with variety)
  { id: 'c5',  name: 'Jab Cross Hook',       notation: '1-2-3',   callout: 'jab cross hook',       difficulty: 2 },
  { id: 'c6',  name: 'Double Jab Cross',     notation: '1-1-2',   callout: 'double jab cross',     difficulty: 2 },
  { id: 'c7',  name: 'Cross Hook Cross',     notation: '2-3-2',   callout: 'cross hook cross',     difficulty: 2 },
  { id: 'c8',  name: 'Jab Cross Body Hook',  notation: '1-2-3b',  callout: 'jab cross body hook',  difficulty: 2 },
  { id: 'c9',  name: 'Jab Uppercut Cross',   notation: '1-6-2',   callout: 'jab uppercut cross',   difficulty: 2 },
  { id: 'c20', name: 'Jab Hook',             notation: '1-3',     callout: 'jab hook',             difficulty: 2 },
  { id: 'c21', name: 'Hook Cross',           notation: '3-2',     callout: 'hook cross',           difficulty: 2 },
  { id: 'c22', name: 'Body Jab Cross',       notation: '1b-2',    callout: 'body jab, cross',      difficulty: 2 },
  { id: 'c23', name: 'Double Jab Hook',      notation: '1-1-3',   callout: 'double jab hook',      difficulty: 2 },
  { id: 'c24', name: 'Uppercut Hook',        notation: '5-3',     callout: 'uppercut hook',        difficulty: 2 },
  { id: 'c25', name: 'Jab Cross Uppercut',   notation: '1-2-6',   callout: 'jab cross uppercut',   difficulty: 2 },
  { id: 'c26', name: 'Cross Body Hook',      notation: '2-3b',    callout: 'cross body hook',      difficulty: 2 },
  { id: 'c27', name: 'Body Hook Hook',       notation: '3b-3',    callout: 'body hook, hook',      difficulty: 2 },
  { id: 'c28', name: 'Jab Body Cross',       notation: '1-2b',    callout: 'jab, body cross',      difficulty: 2 },

  // Difficulty 3 — Advanced (4-5 punch combinations & level changes)
  { id: 'c10', name: 'Jab Cross Hook Cross',         notation: '1-2-3-2',    callout: 'jab cross hook cross',         difficulty: 3 },
  { id: 'c11', name: 'Double Jab Cross Hook',        notation: '1-1-2-3',    callout: 'double jab cross hook',        difficulty: 3 },
  { id: 'c12', name: 'Jab Cross Uppercut Hook',      notation: '1-2-5-3',    callout: 'jab cross uppercut hook',      difficulty: 3 },
  { id: 'c13', name: 'Cross Hook Uppercut Cross',    notation: '2-3-6-2',    callout: 'cross hook uppercut cross',    difficulty: 3 },
  { id: 'c14', name: 'Jab Cross Body Hook Cross',    notation: '1-2-3b-2',   callout: 'jab cross body hook cross',    difficulty: 3 },
  { id: 'c29', name: 'Jab Cross Hook Body Hook',     notation: '1-2-3-3b',   callout: 'jab cross hook body hook',     difficulty: 3 },
  { id: 'c30', name: 'Double Jab Cross Hook Cross',  notation: '1-1-2-3-2',  callout: 'double jab cross hook cross',  difficulty: 3 },
  { id: 'c31', name: 'Jab Body Cross Hook Cross',    notation: '1-2b-3-2',   callout: 'jab body cross hook cross',    difficulty: 3 },
  { id: 'c32', name: 'Jab Cross Body Hook Uppercut', notation: '1-2-3b-6',   callout: 'jab cross body hook uppercut', difficulty: 3 },
  { id: 'c33', name: 'Hook Uppercut Hook Cross',     notation: '3-6-3-2',    callout: 'hook uppercut hook cross',     difficulty: 3 },
  { id: 'c34', name: 'Jab Body Jab Cross Hook',      notation: '1-1b-2-3',   callout: 'jab body jab cross hook',      difficulty: 3 },
  { id: 'c35', name: 'Cross Hook Body Hook Cross',   notation: '2-3-3b-2',   callout: 'cross hook body hook cross',   difficulty: 3 },
  { id: 'c36', name: 'Jab Uppercut Hook Cross',      notation: '1-5-3-2',    callout: 'jab uppercut hook cross',      difficulty: 3 },
  { id: 'c37', name: 'Double Jab Body Cross Hook',   notation: '1-1-2b-3',   callout: 'double jab body cross hook',   difficulty: 3 },
];

// =============================================================================
// DEFENSE DRILL SYSTEM — 3 phases of real boxing defensive training
// =============================================================================

/**
 * Phase 1: HEAD MOVEMENT — basic slips, rolls, ducks.
 * Teaches rhythm: slip left-right-left-right, then add rolls and ducks.
 * Builds the muscle memory of moving your head off the center line.
 */
export const DEFENSE_PHASE_1: DefensePrompt[] = [
  { id: 'd1',  command: 'SLIP LEFT',       color: '#007AFF' },
  { id: 'd2',  command: 'SLIP RIGHT',      color: '#5856D6' },
  { id: 'd3',  command: 'ROLL UNDER',      color: '#FF9500' },
  { id: 'd4',  command: 'DUCK',            color: '#AF52DE' },
  { id: 'd5',  command: 'PULL BACK',       color: '#34C759' },
  { id: 'd6',  command: 'CATCH',           color: '#FF3B30' },
  { id: 'd7',  command: 'SHOULDER ROLL',   color: '#FF9500' },
  { id: 'd8',  command: 'PARRY',           color: '#007AFF' },
  { id: 'd9',  command: 'BLOCK',           color: '#FF3B30' },
];

/**
 * Phase 2: DEFENSE + COUNTER — slip then immediately counter.
 * Real boxing: defense is only useful if you punch back.
 * Each prompt is a defensive action followed by a counter punch.
 */
export const DEFENSE_PHASE_2: DefensePrompt[] = [
  { id: 'd10', command: 'SLIP LEFT, CROSS',       color: '#007AFF' },
  { id: 'd11', command: 'SLIP RIGHT, HOOK',       color: '#5856D6' },
  { id: 'd12', command: 'ROLL, HOOK',             color: '#FF9500' },
  { id: 'd13', command: 'PULL BACK, JAB',         color: '#34C759' },
  { id: 'd14', command: 'DUCK, BODY HOOK',        color: '#AF52DE' },
  { id: 'd15', command: 'CATCH, CROSS',           color: '#FF3B30' },
  { id: 'd16', command: 'SLIP LEFT, UPPERCUT',    color: '#007AFF' },
  { id: 'd17', command: 'ROLL, CROSS HOOK',       color: '#FF9500' },
  { id: 'd18', command: 'PARRY, JAB CROSS',       color: '#007AFF' },
  { id: 'd19', command: 'SHOULDER ROLL, CROSS',   color: '#FF9500' },
  { id: 'd30', command: 'DUCK, UPPERCUT',         color: '#AF52DE' },
  { id: 'd31', command: 'CATCH, HOOK',            color: '#FF3B30' },
  { id: 'd32', command: 'BLOCK, BODY HOOK',       color: '#FF3B30' },
  { id: 'd33', command: 'SLIP RIGHT, CROSS',      color: '#5856D6' },
];

/**
 * Phase 3: FULL DEFENSE + FOOTWORK — everything combined.
 * Adds lateral movement, pivots, angles. The hardest phase.
 * Simulates real ring movement under pressure.
 */
export const DEFENSE_PHASE_3: DefensePrompt[] = [
  { id: 'd20', command: 'PIVOT LEFT',                   color: '#00C7BE' },
  { id: 'd21', command: 'PIVOT RIGHT',                  color: '#00C7BE' },
  { id: 'd22', command: 'STEP BACK, JAB',               color: '#34C759' },
  { id: 'd23', command: 'ANGLE LEFT, CROSS',            color: '#007AFF' },
  { id: 'd24', command: 'ANGLE RIGHT, HOOK',            color: '#5856D6' },
  { id: 'd25', command: 'LATERAL LEFT',                 color: '#00C7BE' },
  { id: 'd26', command: 'LATERAL RIGHT',                color: '#00C7BE' },
  { id: 'd27', command: 'SLIP LEFT, PIVOT RIGHT',       color: '#FF9500' },
  { id: 'd28', command: 'DUCK, STEP BACK',              color: '#AF52DE' },
  { id: 'd29', command: 'ROLL, ANGLE LEFT',             color: '#FF9500' },
  { id: 'd34', command: 'PIVOT LEFT, CROSS',            color: '#00C7BE' },
  { id: 'd35', command: 'STEP BACK, DOUBLE JAB',        color: '#34C759' },
  { id: 'd36', command: 'ANGLE RIGHT, BODY HOOK',       color: '#5856D6' },
  { id: 'd37', command: 'LATERAL LEFT, HOOK',           color: '#00C7BE' },
  { id: 'd38', command: 'SLIP RIGHT, PIVOT LEFT',       color: '#FF9500' },
  { id: 'd39', command: 'DUCK, PIVOT RIGHT, CROSS',     color: '#AF52DE' },
  { id: 'd40', command: 'ROLL, ANGLE RIGHT, HOOK',      color: '#FF9500' },
];

// Legacy compat — flat list of all defense prompts
export const DEFENSE_PROMPTS: DefensePrompt[] = [
  ...DEFENSE_PHASE_1,
  ...DEFENSE_PHASE_2,
  ...DEFENSE_PHASE_3,
];

// Phase intervals: [min, max] ms between prompts per phase
// Phase 1 is relaxed, phase 3 is intense
export const DEFENSE_PHASE_INTERVALS: [number, number][] = [
  [2800, 4200],  // Phase 1: head movement — learn the rhythm
  [2200, 3500],  // Phase 2: defense + counter — quicker reactions
  [1600, 2800],  // Phase 3: full defense + footwork — real pressure
];

// Phase durations within a 90s drill
export const DEFENSE_PHASE_DURATIONS = [28, 30, 32]; // Phase 3 gets a bit more time
export const DEFENSE_REST_DURATION = 5; // 5s rest between phases

// Phase names for announcements
export const DEFENSE_PHASE_NAMES = [
  'Head Movement',
  'Defense and Counter',
  'Footwork and Defense',
];

// =============================================================================
// TEMPO COACHING CUES
// =============================================================================

export const TEMPO_PACE_CUES = [
  'Dig to the body!',
  'Double up the jab!',
  'Hands up, keep punching!',
  'Snap those punches!',
  'Sit down on your shots!',
  'Move your head between combos!',
  'Work the angles!',
  'Touch the jab, set up the cross!',
  'Mix in uppercuts!',
  'Go to the body!',
  'Turn your punches over!',
  'Stay behind the jab!',
  'Throw in combinations!',
  'Let the hands go!',
  'Change levels!',
  'Stay sharp!',
];

export const TEMPO_PUSH_CUES = [
  'Pick it up!',
  'Push the pace!',
  'More output!',
  "Don't coast!",
  'Level up!',
  'Faster hands!',
  'More volume!',
  "Don't slow down!",
  'Step on the gas!',
  'Increase the pressure!',
];

export const TEMPO_FINISH_CUES = [
  'Empty the tank!',
  'Last push, everything you got!',
  'Finish strong!',
  'Championship rounds!',
  'Leave it all in the ring!',
  'Thirty seconds, let it fly!',
  'Final burst!',
  "Don't leave anything!",
];

// =============================================================================
// HELPERS
// =============================================================================

export function getCombosForDifficulty(difficulty: 1 | 2 | 3): ComboSequence[] {
  return COMBOS.filter((c) => c.difficulty <= difficulty);
}

export function getRandomCombo(difficulty: 1 | 2 | 3): ComboSequence {
  const available = getCombosForDifficulty(difficulty);
  return available[Math.floor(Math.random() * available.length)];
}

export function getRandomDefensePrompt(): DefensePrompt {
  return DEFENSE_PROMPTS[Math.floor(Math.random() * DEFENSE_PROMPTS.length)];
}

/** Get a random prompt from a specific defense phase (1, 2, or 3) */
export function getPhasePrompt(phase: number): DefensePrompt {
  const pool = phase === 1 ? DEFENSE_PHASE_1 : phase === 2 ? DEFENSE_PHASE_2 : DEFENSE_PHASE_3;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Get a random coaching cue for tempo round */
export function getRandomTempoCue(): string {
  return TEMPO_PACE_CUES[Math.floor(Math.random() * TEMPO_PACE_CUES.length)];
}

export function getRandomPushCue(): string {
  return TEMPO_PUSH_CUES[Math.floor(Math.random() * TEMPO_PUSH_CUES.length)];
}

export function getRandomFinishCue(): string {
  return TEMPO_FINISH_CUES[Math.floor(Math.random() * TEMPO_FINISH_CUES.length)];
}

// =============================================================================
// AI SPARRING — Combined attack pool and counter cues
// =============================================================================

// ── All sparring attacks in one pool (28 attacks, difficulty 1-3) ──

const ALL_SPARRING_ATTACKS: SparringAttack[] = [
  // ── Jab-heavy attacks ──
  { id: 'jm1',  callout: 'Jab!',                   defenseHint: 'Slip right',              difficulty: 1 },
  { id: 'jm2',  callout: 'Double jab!',             defenseHint: 'Slip right, slip right',  difficulty: 1 },
  { id: 'jm3',  callout: 'Jab to the body!',        defenseHint: 'Block low',               difficulty: 1 },
  { id: 'jm4',  callout: 'Jab, cross!',             defenseHint: 'Slip right, slip left',   difficulty: 2 },
  { id: 'jm5',  callout: 'Triple jab!',             defenseHint: 'Pull back',               difficulty: 2 },
  { id: 'jm6',  callout: 'Jab, step jab!',          defenseHint: 'Pivot right',             difficulty: 2 },
  { id: 'jm7',  callout: 'Jab, cross, jab!',        defenseHint: 'Slip, slip, catch',       difficulty: 3 },
  { id: 'jm8',  callout: 'Jab, jab body!',          defenseHint: 'Parry, block low',        difficulty: 2 },
  { id: 'jm9',  callout: 'Jab, cross, body!',       defenseHint: 'Slip, slip, block low',   difficulty: 3 },
  { id: 'jm10', callout: 'Double jab, cross!',      defenseHint: 'Pull back, slip left',    difficulty: 3 },

  // ── Pressure / power attacks ──
  { id: 'pf1',  callout: 'Body hook!',              defenseHint: 'Elbow block',             difficulty: 1 },
  { id: 'pf2',  callout: 'Hook!',                   defenseHint: 'Duck',                    difficulty: 1 },
  { id: 'pf3',  callout: 'Overhand!',               defenseHint: 'Roll under',              difficulty: 1 },
  { id: 'pf4',  callout: 'Hook, body hook!',        defenseHint: 'Duck, block low',         difficulty: 2 },
  { id: 'pf5',  callout: 'Body, body, head!',       defenseHint: 'Block low, catch',        difficulty: 2 },
  { id: 'pf6',  callout: 'Uppercut!',               defenseHint: 'Pull back',               difficulty: 2 },
  { id: 'pf7',  callout: 'Hook, uppercut, hook!',   defenseHint: 'Duck, pull, duck',        difficulty: 3 },
  { id: 'pf8',  callout: 'Body uppercut!',          defenseHint: 'Block low',               difficulty: 1 },
  { id: 'pf9',  callout: 'Double body hook!',       defenseHint: 'Elbow block, block low',  difficulty: 2 },
  { id: 'pf10', callout: 'Hook, hook, cross!',      defenseHint: 'Duck, duck, slip left',   difficulty: 3 },
  { id: 'pf11', callout: 'Body, uppercut, hook!',   defenseHint: 'Block low, pull, duck',   difficulty: 3 },
  { id: 'pf12', callout: 'Overhand, body hook!',    defenseHint: 'Roll under, block low',   difficulty: 3 },

  // ── Counter-style attacks ──
  { id: 'cp1',  callout: 'Cross!',                  defenseHint: 'Slip left',               difficulty: 1 },
  { id: 'cp2',  callout: 'Pull counter!',           defenseHint: 'Catch',                   difficulty: 1 },
  { id: 'cp3',  callout: 'Check hook!',             defenseHint: 'Step back',               difficulty: 1 },
  { id: 'cp4',  callout: 'Cross, hook!',            defenseHint: 'Slip left, duck',         difficulty: 2 },
  { id: 'cp5',  callout: 'Jab, pull cross!',        defenseHint: 'Slip, pull back',         difficulty: 2 },
  { id: 'cp6',  callout: 'Counter cross!',          defenseHint: 'Slip left',               difficulty: 2 },
  { id: 'cp7',  callout: 'Hook, cross, hook!',      defenseHint: 'Duck, slip, duck',        difficulty: 3 },
  { id: 'cp8',  callout: 'Catch and shoot!',        defenseHint: 'Parry',                   difficulty: 1 },
  { id: 'cp9',  callout: 'Cross, body, head!',      defenseHint: 'Slip left, block, catch', difficulty: 3 },
  { id: 'cp10', callout: 'Jab, check hook!',        defenseHint: 'Slip, step back',         difficulty: 2 },

  // ── Unorthodox / switch attacks ──
  { id: 'sh1',  callout: 'Switch jab!',             defenseHint: 'Slip left',               difficulty: 1 },
  { id: 'sh2',  callout: 'Southpaw cross!',         defenseHint: 'Slip right',              difficulty: 1 },
  { id: 'sh3',  callout: 'Lead uppercut!',          defenseHint: 'Pull back',               difficulty: 1 },
  { id: 'sh4',  callout: 'Switch hook!',            defenseHint: 'Duck',                    difficulty: 2 },
  { id: 'sh5',  callout: 'Southpaw body!',          defenseHint: 'Block low',               difficulty: 2 },
  { id: 'sh6',  callout: 'Switch jab, cross!',      defenseHint: 'Slip left, slip right',   difficulty: 2 },
  { id: 'sh7',  callout: 'Switch combo!',           defenseHint: 'Roll, pivot away',        difficulty: 3 },
  { id: 'sh8',  callout: 'Southpaw hook, cross!',   defenseHint: 'Duck, slip right',        difficulty: 3 },
  { id: 'sh9',  callout: 'Lead overhand!',          defenseHint: 'Roll under',              difficulty: 2 },
  { id: 'sh10', callout: 'Switch uppercut, hook!',  defenseHint: 'Pull back, duck',         difficulty: 3 },
];

// ── Counter cues ──

export const COUNTER_CUES = [
  'Counter!',
  'Now!',
  'Fire back!',
  'Your turn!',
  'Hit back!',
  'Attack!',
  'Go!',
  'Counter now!',
  'Punish it!',
  'Make them pay!',
  'Right there!',
  'Let it go!',
];

export const LATE_ROUND_CUES = [
  'Championship rounds!',
  'Dig deep!',
  'Don\'t let up!',
  'Push through!',
  'Final push!',
  'Show some heart!',
  'This is your round!',
  'Leave it in the ring!',
  'Strong finish!',
];

export const OPENING_CUES = [
  'Touch gloves.',
  'Stay relaxed.',
  'Find your range.',
  'Settle in.',
  'Establish the jab.',
  'Feel them out.',
];

// ── Sparring helpers ──

export function getAttacksForDifficulty(difficulty: 1 | 2 | 3): SparringAttack[] {
  return ALL_SPARRING_ATTACKS.filter((a) => a.difficulty <= difficulty);
}

export function getRandomSparringAttack(difficulty: 1 | 2 | 3): SparringAttack {
  const pool = getAttacksForDifficulty(difficulty);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getRandomCounterCue(): string {
  return COUNTER_CUES[Math.floor(Math.random() * COUNTER_CUES.length)];
}

// =============================================================================
// STANCE-SPECIFIC COACHING — used during workouts for users with a known stance
// =============================================================================

// Only orthodox, southpaw, switch get cues. 'not_sure' / null → no cues.
const STANCE_COACHING: Record<string, string[]> = {
  orthodox: [
    'Rotate those hips into the cross!',
    'Snap the jab, load the right!',
    'Power from the back foot!',
    'Turn your right hand over!',
    'Drive that right hip forward!',
    'Stay behind that left jab!',
  ],
  southpaw: [
    'Use your angle advantage!',
    'Load that left cross!',
    'Sharpen the lead right hand!',
    'Step outside their lead foot!',
    'Your angle is your weapon!',
    'Drive that left hip through!',
  ],
  switch: [
    'Switch it up!',
    'Change angles, change stance!',
    'Hit from the other side!',
    'Keep them guessing!',
    'Switch and fire!',
    'Both sides, stay balanced!',
  ],
};

/** Get a random stance-specific coaching cue. Returns null for not_sure/null. */
export function getStanceCoachingCue(stance: FighterStance | null): string | null {
  if (!stance || stance === 'not_sure') return null;
  const pool = STANCE_COACHING[stance];
  if (!pool || pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

const STANCE_LABELS: Record<string, string> = {
  orthodox: 'Orthodox stance.',
  southpaw: 'Southpaw stance.',
  switch: 'Switch stance.',
};

/** Get a stance-aware opening announcement. Returns null for not_sure/null. */
export function getStanceOpeningAnnouncement(stance: FighterStance | null): string | null {
  if (!stance || stance === 'not_sure') return null;
  return STANCE_LABELS[stance] ?? null;
}
