import { TrainingMode } from '@/lib/types';

// =============================================================================
// REST COACHING — spoken during rest periods between rounds/phases
// =============================================================================

const COMBO_REST_TIPS = [
  'Shake out your hands. Stay loose.',
  'Breathe through the nose. Recover.',
  'Think about your form. Clean punches win fights.',
  'Relax your shoulders. Tension kills speed.',
  'Stay light on your feet. Reset your stance.',
  'Visualize the combos. See them before you throw them.',
  'Roll your shoulders out. Stay fresh.',
  'Focus on your jab. Everything starts there.',
  'Keep your chin tucked. Even on the bag.',
  'Hydrate if you need to. Quick sip.',
  'Good work. Control your breathing.',
  'Drop your hands, shake them out. Get ready.',
];

const DEFENSE_REST_TIPS = [
  'Stay balanced. Weight on the balls of your feet.',
  'Breathe. Defense is about timing, not panic.',
  'Keep your hands up. Discipline wins rounds.',
  'Think about your head position. Off the center line.',
  'Relax your neck. Fluid movement beats stiff reactions.',
  'Reset your guard. Elbows tight.',
  'Good defense creates offense. Remember that.',
  'Stay patient. Let the rhythm come to you.',
  'Think about angles. Move your feet, not just your head.',
  'Breathe out on every movement. Stay relaxed.',
  'Good work. Shake out and reset.',
  'Keep your eyes up. See the punches early.',
];

const SPARRING_REST_TIPS = [
  'Breathe. Settle your heart rate.',
  'Think about your counters. What openings did you see?',
  'Stay composed. Controlled aggression wins rounds.',
  'Replay the last round. What worked?',
  'Hands up, chin down. Basics win fights.',
  'Control the distance. Use your jab to manage range.',
  'Think about your timing. Counter a split second earlier.',
  'Good round. Stay focused for the next one.',
  'Recover your legs. You need them fresh.',
  'Visualize your game plan. Stick to it.',
  'Deep breaths. In through the nose, out through the mouth.',
  'Stay sharp. Champions fight hardest in the later rounds.',
];

const REST_TIPS: Record<string, string[]> = {
  combo: COMBO_REST_TIPS,
  defense: DEFENSE_REST_TIPS,
  sparring: SPARRING_REST_TIPS,
  tempo: COMBO_REST_TIPS,
};

// =============================================================================
// REST PREP — templates for what's coming next
// =============================================================================

const REST_PREP_TEMPLATES: Record<string, Record<string, string[]>> = {
  combo: {
    easy: [
      'Next round — basic combos. Find your rhythm.',
      'Coming up — keep it simple and sharp.',
    ],
    medium: [
      'Next round — intermediate combos. Focus on flow.',
      'Coming up — longer combos. Stay composed.',
    ],
    hard: [
      'Next round — advanced combos. Show what you got.',
      'Coming up — complex sequences. Trust your hands.',
    ],
  },
  defense: {
    '1': [
      'Next phase — head movement. Stay light and reactive.',
      'Coming up — slips and rolls. Move your head.',
    ],
    '2': [
      'Next phase — defense and counter. Fire back after every slip.',
      'Coming up — counter punching. Defend then attack.',
    ],
    '3': [
      'Next phase — full defense with footwork. Everything together.',
      'Coming up — footwork and angles. Move your feet.',
    ],
  },
  sparring: {
    easy: [
      'Next round — stay composed. Pick your shots.',
      'Coming up — keep it technical. Smart boxing.',
    ],
    medium: [
      'Next round — increase the pressure. Controlled aggression.',
      'Coming up — time to push. Show some initiative.',
    ],
    hard: [
      'Next round — championship round. Leave it all in the ring.',
      'Coming up — final round. Everything you got.',
    ],
  },
};

// =============================================================================
// MILESTONE CUES — spoken at key moments during sessions
// =============================================================================

const MILESTONE_CUES_10 = [
  '10 combos down! Keep going!',
  '10 combos in! Nice pace!',
];

const MILESTONE_HALFWAY = [
  'Halfway! Stay strong!',
  'Halfway there! Keep pushing!',
  'Halfway done! Stay sharp!',
];

const MILESTONE_LAST_30 = [
  'Last 30 seconds! Finish strong!',
  '30 seconds left! Empty the tank!',
  'Almost there! Give it everything!',
];

// =============================================================================
// ENCOURAGEMENT — short praise cues
// =============================================================================

const ENCOURAGEMENT_CUES = [
  'Good!',
  'Nice work!',
  'Keep it up!',
  "That's it!",
  'Sharp!',
  'Clean!',
  'There you go!',
  'Stay on it!',
  'Beautiful!',
  'Great hands!',
];

// =============================================================================
// WARM-UP CUES — for Full Workout warm-up phase
// =============================================================================

export const WARMUP_CUES = [
  'Start with some light shadow boxing. Stay loose.',
  'Roll your shoulders. Loosen up your arms.',
  'Light footwork. Bounce around. Find your rhythm.',
  'Throw some easy jabs. Wake up those hands.',
  'Move your head side to side. Get your neck warm.',
  'Circle left, circle right. Stay light on your feet.',
  'Slow combinations. Focus on form, not speed.',
  'Deep breath in. And out. Get your mind right.',
  'Easy body rotation. Twist and turn. Loosen the core.',
  'Practice your slips. Slow and controlled.',
];

// =============================================================================
// COOL-DOWN CUES — breathing guidance for Full Workout cool-down
// =============================================================================

export const COOLDOWN_CUES = [
  'Slow it down. Deep breaths.',
  'In through the nose. Out through the mouth.',
  'Shake out your hands. Let the tension go.',
  'Slow your breathing. Four counts in, four counts out.',
  'Nice and easy. You earned this cool-down.',
  'Roll your shoulders back. Release the tension.',
  'Great workout. Let your heart rate come down.',
  'Deep breath. Hold it. And release.',
  'Light stretching if you need it. Shoulders and arms.',
  'Good work today. Focus on recovery.',
];

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getRestTip(mode: TrainingMode): string {
  const pool = REST_TIPS[mode] || COMBO_REST_TIPS;
  return randomFrom(pool);
}

export function getRestPrep(
  mode: TrainingMode,
  nextRound: number,
  difficulty: number,
): string {
  if (mode === 'defense') {
    const phaseKey = String(Math.min(nextRound, 3));
    const pool = REST_PREP_TEMPLATES.defense[phaseKey] || REST_PREP_TEMPLATES.defense['1'];
    return randomFrom(pool);
  }

  const modeKey = mode === 'sparring' ? 'sparring' : 'combo';
  const diffKey = difficulty <= 1 ? 'easy' : difficulty >= 3 ? 'hard' : 'medium';
  const pool = REST_PREP_TEMPLATES[modeKey]?.[diffKey] || REST_PREP_TEMPLATES.combo.medium;
  return randomFrom(pool);
}

export function getMilestoneCue(type: 'combo_10' | 'halfway' | 'last_30'): string {
  if (type === 'combo_10') return randomFrom(MILESTONE_CUES_10);
  if (type === 'halfway') return randomFrom(MILESTONE_HALFWAY);
  return randomFrom(MILESTONE_LAST_30);
}

export function getEncouragementCue(): string {
  return randomFrom(ENCOURAGEMENT_CUES);
}

export function getWarmupCue(): string {
  return randomFrom(WARMUP_CUES);
}

export function getCooldownCue(): string {
  return randomFrom(COOLDOWN_CUES);
}
