import { FighterStance } from '@/lib/types';

// =============================================================================
// BOOSTER TIP TYPES
// =============================================================================

export type BoosterCategory = 'offense' | 'defense' | 'conditioning';

export interface BoosterTip {
  id: string;
  category: BoosterCategory;
  title: string;
  tip: string;
  stanceSpecific?: Partial<Record<FighterStance, string>>;
}

// =============================================================================
// TIPS CONTENT — 6 per category (18 total)
// =============================================================================

export const OFFENSE_TIPS: BoosterTip[] = [
  {
    id: 'double-up-the-jab',
    category: 'offense',
    title: 'Double Up the Jab',
    tip: 'Throw two quick jabs before your cross. The first jab measures distance, the second disrupts their guard — then the cross lands clean.',
    stanceSpecific: {
      orthodox: 'From orthodox, your left jab is your range-finder. Double it up fast, then rotate your hips into the right cross.',
      southpaw: 'As a southpaw, your right jab comes from an unfamiliar angle. Double it up — most opponents aren\'t used to dealing with it.',
    },
  },
  {
    id: 'load-your-cross-from-the-hips',
    category: 'offense',
    title: 'Load Your Cross From the Hips',
    tip: 'Power comes from rotation, not arm strength. Drive your rear hip forward as you throw — the punch should feel like a whip, not a push.',
    stanceSpecific: {
      orthodox: 'Your right cross gets its power from rotating your right hip forward. Push off the ball of your back foot.',
      southpaw: 'Your left cross is your money punch. Drive your left hip forward and rotate through — southpaw power shots are devastating.',
    },
  },
  {
    id: 'set-up-the-hook',
    category: 'offense',
    title: 'Set Up the Hook',
    tip: 'Never lead with a hook. Throw a jab or cross first to get their guard high, then come around with the hook where they can\'t see it.',
  },
  {
    id: 'combo-flow-stay-relaxed',
    category: 'offense',
    title: 'Combo Flow: Stay Relaxed',
    tip: 'Tension kills speed. Stay loose between punches and only tighten your fist on impact. Relaxed shoulders let combos flow naturally.',
    stanceSpecific: {
      switch: 'As a switch hitter, staying relaxed is even more important. Tension makes stance transitions slow and telegraphed.',
    },
  },
  {
    id: 'body-head-body',
    category: 'offense',
    title: 'Body-Head-Body',
    tip: 'Go downstairs to bring their guard down, then come upstairs. The body-head-body pattern is one of the most effective in boxing.',
  },
  {
    id: 'punch-through-the-target',
    category: 'offense',
    title: 'Punch Through the Target',
    tip: 'Don\'t aim at the surface — aim 6 inches behind it. Punching through generates more force and ensures full extension.',
  },
];

export const DEFENSE_TIPS: BoosterTip[] = [
  {
    id: 'slip-dont-lean',
    category: 'defense',
    title: 'Slip, Don\'t Lean',
    tip: 'When slipping, bend at the waist and move your head off the center line — don\'t just lean back. A proper slip loads your counter-punch.',
    stanceSpecific: {
      orthodox: 'Slip right to avoid jabs, slip left to avoid crosses. From orthodox, slipping left loads your right cross for the counter.',
      southpaw: 'As a southpaw facing orthodox fighters, slip right to avoid their cross and load your left hand for a devastating counter.',
    },
  },
  {
    id: 'hands-up-chin-down',
    category: 'defense',
    title: 'Hands Up, Chin Down',
    tip: 'The simplest defense is the best. Keep your hands glued to your cheekbones and your chin tucked behind your lead shoulder.',
  },
  {
    id: 'move-your-head-after-every-punch',
    category: 'defense',
    title: 'Move Your Head After Every Punch',
    tip: 'Throw a punch, move your head. This simple habit makes you much harder to counter. Punch, slip, punch — never be where they expect.',
  },
  {
    id: 'control-distance-with-the-jab',
    category: 'defense',
    title: 'Control Distance With the Jab',
    tip: 'Your jab is your best defensive weapon. Use it to keep opponents at your range and disrupt their rhythm before they can attack.',
    stanceSpecific: {
      southpaw: 'Your southpaw jab naturally crosses their guard. Use it to smother their right hand and control the fight at your range.',
    },
  },
  {
    id: 'pivot-after-slipping',
    category: 'defense',
    title: 'Pivot After Slipping',
    tip: 'Don\'t just slip and stand there. After slipping, pivot to a new angle. Now you\'re out of the line of fire and in position to counter.',
    stanceSpecific: {
      switch: 'Switch hitters can pivot into a stance change. Slip, pivot, and you\'re throwing from a completely different angle.',
    },
  },
  {
    id: 'catch-and-counter',
    category: 'defense',
    title: 'Catch and Counter',
    tip: 'When you catch a punch on your glove, immediately fire back. The catch-cross is one of the fastest counters in boxing.',
  },
];

export const CONDITIONING_TIPS: BoosterTip[] = [
  {
    id: 'breathe-with-every-punch',
    category: 'conditioning',
    title: 'Breathe With Every Punch',
    tip: 'Exhale sharply on every punch — "tss" or "shh". This prevents breath-holding which causes you to gas out early.',
  },
  {
    id: 'pace-the-first-minute',
    category: 'conditioning',
    title: 'Pace the First Minute',
    tip: 'Don\'t go 100% out of the gate. Settle into 70% output for the first 30 seconds, then build. Starting too fast leads to fading hard.',
  },
  {
    id: 'active-rest-between-rounds',
    category: 'conditioning',
    title: 'Active Rest Between Rounds',
    tip: 'During rest periods, keep moving — walk, bounce lightly, shake out your arms. Standing still causes blood to pool and makes the next round harder.',
  },
  {
    id: 'jump-rope-for-fight-cardio',
    category: 'conditioning',
    title: 'Jump Rope for Fight Cardio',
    tip: 'Jump rope mimics boxing\'s start-stop demands better than running. 3 minutes on, 1 minute off — same rhythm as a real fight.',
  },
  {
    id: 'shadow-box-to-recover',
    category: 'conditioning',
    title: 'Shadow Box to Recover',
    tip: 'On rest days, light shadow boxing keeps your muscles active without overtraining. Focus on technique at 40% intensity.',
    stanceSpecific: {
      switch: 'Use recovery shadow boxing to practice your weaker stance. Low intensity is the perfect time to build comfort switching.',
    },
  },
  {
    id: 'finish-strong-always',
    category: 'conditioning',
    title: 'Finish Strong, Always',
    tip: 'The last 30 seconds of every round matter most. Push through fatigue — this is where real conditioning gets built.',
  },
];

