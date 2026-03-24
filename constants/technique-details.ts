import { BoosterCategory } from '@/constants/boosters';

// =============================================================================
// TECHNIQUE DETAIL TYPES
// =============================================================================

export interface TechniqueDetail {
  id: string;
  title: string;
  category: BoosterCategory;
  summary: string;
  whyItWorks: string;
  howToDoIt: string[];
  commonMistakes: string[];
  whenToUseIt: string;
}

// =============================================================================
// TECHNIQUE DETAILS — 18 total (6 per category)
// =============================================================================

export const TECHNIQUE_DETAILS: TechniqueDetail[] = [
  // ── OFFENSE ─────────────────────────────────────────────────────────────────
  {
    id: 'double-up-the-jab',
    title: 'Double Up the Jab',
    category: 'offense',
    summary: 'Throw two quick jabs before your cross to measure distance and disrupt the guard.',
    whyItWorks:
      'A single jab is easy to read and block. Doubling it forces your opponent to react twice in rapid succession, which overloads their defensive timing. The first jab closes distance and draws their guard high, while the second jab creates a split-second opening for your cross to land clean.',
    howToDoIt: [
      'Start in your stance with your hands up and chin tucked.',
      'Throw a quick, snapping jab aimed at their nose — this is your range-finder.',
      'Without resetting your hand fully, fire a second jab with slightly more extension.',
      'As the second jab lands, begin rotating your hips for the cross.',
      'Let the cross rip straight down the pipe while their guard is still reacting to the double jab.',
    ],
    commonMistakes: [
      'Winding up the first jab — it should be fast and light, not powerful.',
      'Pausing between the two jabs, which gives your opponent time to reset.',
      'Dropping your rear hand while throwing the jabs, leaving yourself open to counters.',
      'Throwing both jabs to the same spot — vary the target (head then body, or vice versa).',
    ],
    whenToUseIt:
      'Best used at range when your opponent is backing up or circling away. The double jab closes distance quickly and sets up your power shot. It is also effective against opponents with a tight guard — the repeated impact disrupts their shell.',
  },
  {
    id: 'load-your-cross-from-the-hips',
    title: 'Load Your Cross From the Hips',
    category: 'offense',
    summary: 'Generate power through hip rotation, not arm strength.',
    whyItWorks:
      'The cross is your most powerful straight punch, but that power comes from kinetic chain transfer — not your arm muscles. When you drive your rear hip forward and rotate through your core, you turn your entire body mass into the punch. This creates a whip-like effect where the fist arrives faster and harder than any arm-only punch could.',
    howToDoIt: [
      'From your stance, push off the ball of your rear foot to initiate the rotation.',
      'Drive your rear hip forward as if you are trying to point it at the target.',
      'Let your shoulder follow the hip — your arm should be the last thing to move.',
      'Extend the punch in a straight line, rotating your fist so the palm faces down on impact.',
      'Snap the punch back immediately, returning to your guard position.',
    ],
    commonMistakes: [
      'Pushing the punch with your arm instead of rotating through your hips.',
      'Lifting your rear heel off the ground instead of pivoting on the ball of the foot.',
      'Over-rotating so your rear shoulder passes your chin, leaving you off-balance.',
      'Reaching with the punch instead of stepping into range first.',
    ],
    whenToUseIt:
      'Use the cross after a jab or when your opponent steps into range. It is your go-to power shot in any straight combination. Avoid throwing it raw from distance without a setup punch — it is easy to see coming without a jab in front of it.',
  },
  {
    id: 'set-up-the-hook',
    title: 'Set Up the Hook',
    category: 'offense',
    summary: 'Never lead with a hook — set it up with straight punches first.',
    whyItWorks:
      'Hooks travel on a curved path, which makes them slower to arrive than straight punches. If you throw one without a setup, a disciplined opponent will see it coming and either block or counter you. By throwing a jab or cross first, you force their guard high and center, which opens up the angle for your hook to land around their defense where they cannot see it.',
    howToDoIt: [
      'Throw a jab or jab-cross to get your opponent reacting to straight punches.',
      'As you retract your last straight punch, shift your weight to your lead foot.',
      'Rotate your lead hip and shoulder together, keeping your elbow at roughly 90 degrees.',
      'Aim to connect with your first two knuckles at the temple or jaw line.',
      'Follow through just past the target, then immediately return to your guard.',
    ],
    commonMistakes: [
      'Winding up by pulling your hand back before throwing — this telegraphs the punch.',
      'Letting your elbow flare out wide, which makes the hook slow and loopy.',
      'Dropping the opposite hand while throwing, leaving the other side of your face exposed.',
    ],
    whenToUseIt:
      'The hook is ideal in close to mid-range, especially after your opponent shells up against straight punches. It is one of the best finishing punches in combinations and is devastating when thrown to the body after going upstairs.',
  },
  {
    id: 'combo-flow-stay-relaxed',
    title: 'Combo Flow: Stay Relaxed',
    category: 'offense',
    summary: 'Tension kills speed — stay loose between punches and tighten only on impact.',
    whyItWorks:
      'Tense muscles are slow muscles. When you clench your fists and lock your shoulders between punches, every subsequent shot in the combination gets slower and more predictable. Staying relaxed between impacts lets your arms whip freely, maintains speed throughout the combo, and conserves energy so you can sustain output over an entire round.',
    howToDoIt: [
      'Shake out your hands before starting — begin from a relaxed, ready position.',
      'As you throw each punch, only clench your fist in the last 6 inches before impact.',
      'Immediately relax your hand after impact as you transition to the next punch.',
      'Keep your shoulders loose — think of your arms as chains attached to your torso.',
      'Focus on smooth transitions rather than loading up every shot for maximum power.',
    ],
    commonMistakes: [
      'Holding your breath while throwing combos — exhale sharply on each punch.',
      'Gripping too tight throughout the entire combination, which fatigues your forearms.',
      'Trying to make every punch in the combo a power shot — let the setup punches be quick and light.',
      'Tensing your traps and neck, which restricts shoulder rotation and slows transitions.',
    ],
    whenToUseIt:
      'Apply this principle in every combination you throw. It matters most during longer 4-6 punch sequences and during the later rounds when fatigue starts to set in. Staying relaxed is the difference between fading out and finishing strong.',
  },
  {
    id: 'body-head-body',
    title: 'Body-Head-Body',
    category: 'offense',
    summary: 'Attack the body to drop the guard, then go upstairs and back down.',
    whyItWorks:
      'Fighters naturally protect what gets hit. When you attack the body, their guard drops to protect the midsection. This opens up the head for clean shots. Going back to the body after the head shot catches them during the transition back — their guard is always one step behind. This pattern exploits the fundamental limitation of having two hands to defend three levels.',
    howToDoIt: [
      'Start with a jab to the body or a lead hook to the body to bring their guard down.',
      'As their hands drop, immediately come upstairs with a straight or hook to the head.',
      'Without pausing, go back downstairs with a body hook or shovel hook.',
      'Maintain your stance and balance throughout — do not lunge into any of the shots.',
      'Use level changes from your knees, not by bending at the waist.',
    ],
    commonMistakes: [
      'Bending at the waist to reach the body instead of sitting down into your legs.',
      'Telegraphing the level change by dipping before the punch is ready.',
      'Throwing the head shot with too much power and losing balance for the return to the body.',
    ],
    whenToUseIt:
      'Effective in mid-range against opponents with a high guard or against taller opponents who leave their body exposed. It works particularly well in the later rounds when body shots accumulate and the opponent becomes more protective of their midsection.',
  },
  {
    id: 'punch-through-the-target',
    title: 'Punch Through the Target',
    category: 'offense',
    summary: 'Aim 6 inches behind the surface to generate more force and full extension.',
    whyItWorks:
      'When you aim at the surface, your body naturally begins decelerating before impact. By visualizing your target as being 6 inches behind the actual surface, you maintain acceleration through the point of contact. This means your fist is still speeding up when it connects, transferring significantly more force. It is the same principle that makes a follow-through essential in baseball and golf.',
    howToDoIt: [
      'Pick your target on your opponent or the bag.',
      'Mentally visualize a point 6 inches directly behind that target.',
      'Throw your punch aiming for that imaginary point behind the surface.',
      'Let your punch fully extend through the target — do not pull it short.',
      'Snap back to your guard only after reaching full extension through the target.',
    ],
    commonMistakes: [
      'Pushing through the target instead of punching through it — maintain snap.',
      'Over-extending and losing balance by leaning too far forward.',
      'Only applying this to power shots — it works for jabs and hooks too.',
      'Aiming too far behind the target, which turns your punch into a push.',
    ],
    whenToUseIt:
      'Apply this to every punch you throw, especially on the heavy bag and during pad work. It is most noticeable on power shots like the cross and hooks, but even a jab benefits from punching through. Focus on it during solo training until it becomes automatic.',
  },

  // ── DEFENSE ─────────────────────────────────────────────────────────────────
  {
    id: 'slip-dont-lean',
    title: 'Slip, Don\'t Lean',
    category: 'defense',
    summary: 'Bend at the waist and move off the center line — never just lean back.',
    whyItWorks:
      'Leaning back to avoid punches takes you off balance and puts you in a terrible position to counter. A proper slip — bending at the waist to move your head laterally off the center line — keeps your weight centered over your feet. This means you are already loaded and ready to fire back the instant the punch misses. Great slipping turns defense into offense.',
    howToDoIt: [
      'Keep your eyes on your opponent — never look down or close your eyes.',
      'As the punch comes, bend slightly at the waist to move your head off the center line.',
      'Slip to the outside of their punching arm (right slip for jabs, left slip for crosses).',
      'Keep your hands up and your weight centered over your feet.',
      'As you slip, rotate your torso to load your counter-punch automatically.',
    ],
    commonMistakes: [
      'Leaning straight back instead of moving laterally — this is the most common error.',
      'Over-slipping by bending too far, which puts you off balance.',
      'Dropping your hands while slipping, leaving your chin exposed if they throw a follow-up.',
      'Slipping too early, which lets them adjust their punch to follow your head.',
    ],
    whenToUseIt:
      'Use slipping against straight punches — jabs and crosses. It is less effective against hooks and uppercuts, which require different defensive movements. Slipping is best at mid-range where you can read the punch coming and have time to react.',
  },
  {
    id: 'hands-up-chin-down',
    title: 'Hands Up, Chin Down',
    category: 'defense',
    summary: 'The simplest and most reliable defense — gloves at your cheekbones, chin tucked.',
    whyItWorks:
      'Every advanced defensive technique starts from this basic position. With your hands at your cheekbones, you can block hooks to the head, parry straight punches, and catch shots on your gloves. With your chin tucked behind your lead shoulder, even punches that get through have to travel through multiple layers of defense. This position is your home base — you always return here.',
    howToDoIt: [
      'Place both hands at cheekbone height, with your gloves lightly touching your face.',
      'Tuck your chin down so it sits behind your lead shoulder.',
      'Keep your elbows close to your body to protect your ribs.',
      'Your eyes should look out just above your gloves — maintain vision at all times.',
      'After every punch you throw, return your hand to this exact position.',
    ],
    commonMistakes: [
      'Letting your hands drift away from your face between punches.',
      'Keeping your chin up and exposed, especially when moving forward.',
      'Flaring your elbows out, which opens up your body to hooks.',
      'Blocking your own vision by holding your hands too high in front of your eyes.',
    ],
    whenToUseIt:
      'This is your default position at all times. Whether you are advancing, retreating, or standing still, your hands should be up and your chin should be down. Return to this position after every offensive or defensive action.',
  },
  {
    id: 'move-your-head-after-every-punch',
    title: 'Move Your Head After Every Punch',
    category: 'defense',
    summary: 'Throw, move, throw — never be where they expect you to be.',
    whyItWorks:
      'After you throw a punch, your opponent knows exactly where your head is — right where it was when you threw. If you stay there, their counter will find you. Moving your head immediately after punching — even a small slip or roll — takes you off the line of fire. This simple habit neutralizes counters and makes you a much harder target to hit.',
    howToDoIt: [
      'Throw your punch with proper form and full commitment.',
      'As you retract the punch, immediately move your head — slip left, slip right, or duck.',
      'The head movement does not need to be dramatic — 3-4 inches off the center line is enough.',
      'Return to your guard position and reset for the next action.',
      'Practice this as a rhythm: punch-slip-punch, not punch-pause-punch.',
    ],
    commonMistakes: [
      'Moving your head before the punch lands, which reduces power and accuracy.',
      'Making the same head movement every time — vary between slips and ducks.',
      'Moving your head but not returning to guard afterward, leaving you in a bad position.',
    ],
    whenToUseIt:
      'After every single punch you throw, at any range. This should become as automatic as returning your hand to your guard. It is especially critical against counter-punchers who time their shots to land right after you throw.',
  },
  {
    id: 'control-distance-with-the-jab',
    title: 'Control Distance With the Jab',
    category: 'defense',
    summary: 'Use your jab as a defensive weapon to manage range and disrupt rhythm.',
    whyItWorks:
      'Most opponents need to get within their punching range to hurt you. Your jab is the longest weapon you have, and when used defensively, it acts as a barrier that keeps them at the distance you choose. A stiff jab to the face stops forward momentum, disrupts their timing, and buys you space to reset. Controlling distance means controlling the fight.',
    howToDoIt: [
      'Keep your jab active — throw it often, even when you are not looking to start a combination.',
      'As your opponent steps forward, time a stiff jab to meet them as they close distance.',
      'Aim for the center of their face to interrupt their vision and rhythm.',
      'Follow the jab with a small step backward or lateral movement to maintain your range.',
      'Vary the speed and timing — mix quick flicking jabs with harder, stopping jabs.',
    ],
    commonMistakes: [
      'Only jabbing when you want to start a combination, not as a defensive tool.',
      'Throwing lazy, arm-only jabs that have no stopping power.',
      'Standing still after jabbing instead of using footwork to maintain distance.',
      'Becoming predictable with your jab timing, allowing them to slip and counter.',
    ],
    whenToUseIt:
      'Use the defensive jab when your opponent is pressing forward, trying to close distance. It is your primary tool for managing range against aggressive fighters. It also works well between combinations to keep them honest while you recover.',
  },
  {
    id: 'pivot-after-slipping',
    title: 'Pivot After Slipping',
    category: 'defense',
    summary: 'After slipping a punch, pivot to a new angle for a superior counter position.',
    whyItWorks:
      'Slipping alone only avoids one punch — you are still in front of your opponent and vulnerable to the follow-up. Adding a pivot after the slip moves you to a superior angle where you can see them but they have to turn to find you. This takes you completely out of their combination and puts you in the perfect position to counter. The best defensive fighters in history all combined slips with pivots.',
    howToDoIt: [
      'Slip the incoming punch by bending at the waist off the center line.',
      'As you slip, plant your lead foot firmly to serve as the pivot point.',
      'Rotate your body around your lead foot, moving to the outside of their lead hand.',
      'As you complete the pivot, you should be at roughly a 45-degree angle to where you started.',
      'Fire your counter-punch from this new angle — they will have to reset to defend it.',
    ],
    commonMistakes: [
      'Pivoting without slipping first — the slip is what creates the opening.',
      'Taking too large a step during the pivot, which slows you down and breaks your balance.',
      'Forgetting to throw after the pivot — the whole point is to counter from a better angle.',
    ],
    whenToUseIt:
      'Use this against aggressive opponents who throw combinations. The slip takes you off the line of the first punch, and the pivot removes you from the entire combination. It is especially effective when you are stuck on the ropes or in the corner and need to create a new angle of escape.',
  },
  {
    id: 'catch-and-counter',
    title: 'Catch and Counter',
    category: 'defense',
    summary: 'Catch punches on your glove and immediately fire back.',
    whyItWorks:
      'The catch is the most energy-efficient defense in boxing — you barely move, absorb the punch on your glove, and fire back instantly. Because you are not moving your body to slip or duck, you are already in position to counter the moment the catch is made. The catch-cross is one of the fastest counters in boxing because the travel distance for your counter-punch is minimal.',
    howToDoIt: [
      'Keep your rear hand tight at your cheekbone — this is your catching hand for jabs.',
      'When you see a jab coming, brace your rear hand slightly to absorb the impact on your palm.',
      'The instant you feel the catch, fire your cross straight down the pipe.',
      'Your counter should launch before their jab hand returns to their guard.',
      'Follow with a hook or additional punches if the opening is there.',
    ],
    commonMistakes: [
      'Reaching out to catch instead of keeping your hand tight to your face.',
      'Waiting too long after the catch to counter — the counter must be immediate.',
      'Only catching with one hand — practice catching crosses with your lead hand too.',
      'Tensing your whole body on the catch instead of just bracing the catching hand.',
    ],
    whenToUseIt:
      'The catch-and-counter is ideal against jabbers and opponents who rely on straight punches. It is most effective at mid-range where their jabs have full extension and you have time to read them. Use it sparingly against power punchers — catching a full-power cross is harder than slipping it.',
  },

  // ── CONDITIONING ────────────────────────────────────────────────────────────
  {
    id: 'breathe-with-every-punch',
    title: 'Breathe With Every Punch',
    category: 'conditioning',
    summary: 'Exhale sharply on every punch to prevent gassing out.',
    whyItWorks:
      'When you hold your breath during combinations, your muscles quickly run out of oxygen and fill with lactic acid — this is what makes you gas out in the second round. A sharp exhale on every punch keeps oxygen flowing, helps you maintain a rhythm, and actually adds power to your shots by engaging your core. Every professional boxer does this — listen for the "tss" sound in any fight.',
    howToDoIt: [
      'Practice the sharp exhale sound ("tss" or "shh") without punching first.',
      'Throw a single jab while exhaling sharply through your teeth on impact.',
      'Build up to combinations, exhaling on every single punch in the sequence.',
      'Between combinations, take one deep breath in through your nose to reload.',
      'Make the exhale automatic — it should happen without thinking about it.',
    ],
    commonMistakes: [
      'Only breathing on power shots and holding your breath on jabs.',
      'Exhaling too forcefully, which wastes energy — the exhale should be short and sharp.',
      'Breathing in through the mouth between combos — nasal breathing recovers you faster.',
      'Forgetting to breathe entirely when under pressure or fatigued.',
    ],
    whenToUseIt:
      'On every single punch, in every single round, whether training or sparring. This is not a sometimes technique — it is a permanent habit. Start practicing it in shadow boxing until it becomes completely automatic.',
  },
  {
    id: 'pace-the-first-minute',
    title: 'Pace the First Minute',
    category: 'conditioning',
    summary: 'Start at 70% and build — going all-out from the start leads to fading hard.',
    whyItWorks:
      'Your body has two energy systems: anaerobic (explosive, short-duration) and aerobic (sustained, slower). Going 100% in the first 30 seconds burns through your anaerobic reserves before your aerobic system ramps up, leaving you gassed with no backup. Starting at 70% lets your aerobic system warm up and take over, giving you a sustainable base to build intensity from. The fighters who look freshest in round 3 are the ones who paced round 1.',
    howToDoIt: [
      'When the round starts, focus on clean technique rather than maximum power.',
      'Throw at a controlled pace for the first 30 seconds — crisp jabs, measured combos.',
      'Around the 30-second mark, begin increasing your output by 10-15%.',
      'By the 1-minute mark, you should be at your working pace — 80-85% intensity.',
      'Save your 100% bursts for the final 30 seconds of each round.',
    ],
    commonMistakes: [
      'Trying to impress yourself (or others) by going hard right away.',
      'Confusing pacing with being lazy — 70% still means clean, active boxing.',
      'Not building at all after the first minute, staying at a low intensity throughout.',
      'Pacing only round 1 but then going all-out in round 2 and fading in round 3.',
    ],
    whenToUseIt:
      'In every round of every training session. This is a fundamental pacing strategy that applies to 2-minute rounds in training, 3-minute rounds in competition, and even during conditioning work like heavy bag rounds.',
  },
  {
    id: 'active-rest-between-rounds',
    title: 'Active Rest Between Rounds',
    category: 'conditioning',
    summary: 'Keep moving during rest — standing still makes the next round harder.',
    whyItWorks:
      'When you stop moving completely between rounds, blood pools in your legs and your heart rate drops too quickly. When the next round starts, your body has to work harder to redistribute blood to your working muscles and ramp your heart rate back up. Light movement during rest keeps blood circulating, maintains your nervous system activation, and helps flush lactic acid from your muscles. You will feel noticeably better going into each subsequent round.',
    howToDoIt: [
      'When the rest period starts, immediately drop your hands and shake them out.',
      'Walk slowly in a small circle or bounce very lightly on the balls of your feet.',
      'Take deep, controlled breaths — in through the nose for 4 counts, out through the mouth for 4 counts.',
      'Roll your shoulders and neck gently to release tension.',
      'As the rest period ends, bring your hands back up and take two sharp breaths to re-engage.',
    ],
    commonMistakes: [
      'Bending over with hands on knees — this restricts your breathing.',
      'Doing too much during rest — this is not a workout, just gentle movement.',
      'Standing completely still and staring at the clock, which lets your body cool down too much.',
      'Not drinking water — small sips during rest are important for hydration.',
    ],
    whenToUseIt:
      'During every rest period in training, whether it is between rounds, between sets of bag work, or during any interval session. Active rest is especially important in multi-round sessions where each round builds on the previous one.',
  },
  {
    id: 'jump-rope-for-fight-cardio',
    title: 'Jump Rope for Fight Cardio',
    category: 'conditioning',
    summary: 'Jump rope mimics boxing rhythm — 3 minutes on, 1 minute off.',
    whyItWorks:
      'Running builds a steady-state aerobic base, but boxing demands start-stop explosive cardio with constant footwork. Jump rope develops exactly this: it trains your calves and ankles for ring movement, builds the rhythmic timing that underpins boxing footwork, and conditions your heart for the intermittent intensity of a real fight. The 3-minutes-on, 1-minute-off structure also mirrors round timing, training your body to sustain output for a full round.',
    howToDoIt: [
      'Start with a basic two-foot bounce at a comfortable pace for 30 seconds.',
      'Switch to alternating feet (running in place) for the next 30 seconds.',
      'Add 15-second speed bursts every minute — spin the rope as fast as you can.',
      'Work up to 3-minute rounds with 1-minute rest, just like boxing rounds.',
      'As you improve, add double-unders and criss-crosses for variety and difficulty.',
    ],
    commonMistakes: [
      'Jumping too high — you only need to clear the rope by an inch.',
      'Using your arms to spin the rope instead of your wrists, which burns out your shoulders.',
      'Going at the same pace the entire time instead of mixing in speed intervals.',
      'Skipping rest periods — rest is part of the training and mirrors fight rhythm.',
    ],
    whenToUseIt:
      'Use jump rope as a warm-up before training (2-3 rounds) or as a standalone conditioning workout (5-6 rounds). It is the single best supplementary exercise for boxing because it trains footwork, timing, and fight-specific cardio simultaneously.',
  },
  {
    id: 'shadow-box-to-recover',
    title: 'Shadow Box to Recover',
    category: 'conditioning',
    summary: 'Light shadow boxing on rest days keeps muscles active without overtraining.',
    whyItWorks:
      'Complete rest lets your muscles recover, but it also lets them stiffen. Light shadow boxing at low intensity keeps blood flowing through your muscles, which speeds up recovery by delivering nutrients and flushing waste products. At 40% intensity, you are not creating new muscle damage — you are just lubricating the system. It also reinforces your technique through repetition, so you are building skill even on your easy days.',
    howToDoIt: [
      'Set a timer for 2-3 rounds of 2 minutes each.',
      'Move slowly and smoothly — this is not a workout, it is active recovery.',
      'Focus entirely on technique: perfect form, full extension, smooth transitions.',
      'Keep your output at 40% — you should be able to hold a conversation while doing it.',
      'Use this time to work on things you normally rush through: footwork, head movement, guard position.',
    ],
    commonMistakes: [
      'Turning it into a real workout by gradually increasing intensity.',
      'Skipping it entirely because it feels too easy — easy is the point.',
      'Only throwing punches without incorporating footwork and defense.',
      'Doing it right before bed — do it earlier in the day so your body can wind down naturally.',
    ],
    whenToUseIt:
      'On your scheduled rest days, or the day after a particularly hard training session. It is also excellent as a morning movement routine to loosen up your body. Keep it strictly low-intensity — if you are sweating hard, you are doing too much.',
  },
  {
    id: 'finish-strong-always',
    title: 'Finish Strong, Always',
    category: 'conditioning',
    summary: 'The last 30 seconds of every round matter most — push through the fatigue.',
    whyItWorks:
      'Your body builds conditioning at the edges of fatigue, not in the comfortable middle. The last 30 seconds of a round is where your muscles are screaming, your lungs are burning, and your brain wants to quit. Pushing through this barrier teaches your body that it can handle more than it thinks. Over time, this mental and physical adaptation means your "gas tank" gets bigger and your fade point moves later and later into each round.',
    howToDoIt: [
      'When you hear the 30-second warning (or estimate it yourself), make a conscious decision to increase output.',
      'Throw harder combinations and move your feet more — do not coast to the bell.',
      'Use a mental cue like "finish strong" to trigger the final push.',
      'Focus on clean technique even while pushing — sloppy hard work is not the goal.',
      'After the round ends, acknowledge the effort — this builds the habit loop.',
    ],
    commonMistakes: [
      'Fading in the last 30 seconds because you went too hard in the first minute.',
      'Only pushing in the last 10 seconds instead of the full final 30.',
      'Sacrificing technique for output — wild punches are not finishing strong.',
      'Only doing this sometimes — consistency is what builds the conditioning adaptation.',
    ],
    whenToUseIt:
      'In every single round of every training session. This is a mindset as much as a technique. Whether you are doing bag work, pad work, shadow boxing, or sparring, the last 30 seconds is always your time to dig deeper. Make it non-negotiable.',
  },
];

// =============================================================================
// HELPER
// =============================================================================

export function getTechniqueById(id: string): TechniqueDetail | undefined {
  return TECHNIQUE_DETAILS.find((t) => t.id === id);
}
