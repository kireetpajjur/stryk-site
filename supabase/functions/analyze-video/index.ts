import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

// =============================================================================
// GEMINI PROMPTS — per round type
// =============================================================================

const BASE_PROMPT = `You are an elite boxing analyst and former world-class trainer. You have trained champions and judged hundreds of fights. Analyze this boxing round video with the precision of a professional judge.

VIDEO CONTINUITY:
- The video may contain cuts, edits, or spliced clips — the user may have trimmed or combined footage from the same session.
- If you notice jump cuts, sudden camera angle changes, or scene transitions, treat the entire video as ONE continuous round and aggregate all action together.
- Re-identify the fighter after each cut using their appearance (clothing, gloves, build) — do NOT assume position is the same after a cut.
- Do NOT reset your counts or analysis at a cut point — keep cumulative totals across all segments.
- Calculate fatigue_curve and punches_per_minute based on the total visible footage duration, not individual clip durations.

SHORT VIDEO PRECISION:
- If the video is under 60 seconds, be EXTRA precise with punch counting. Every single punch matters more in a short clip.
- For very short videos (30-45 seconds), the fatigue_curve will only have 2-3 intervals. That is correct — do NOT pad with extra intervals.
- Count each punch individually. Do NOT estimate or round. Watch carefully and count: jab = 1, cross = 1, hook = 1, etc.
- Short clips amplify any counting error — if you count 20 instead of 40 punches, that halves every metric. Be thorough.

SCORING CALIBRATION:
- 50 = average club-level amateur (basic technique, limited movement)
- 60-70 = competitive amateur (solid fundamentals, occasional errors)
- 70-80 = advanced amateur / novice pro (consistent technique, good ring awareness)
- 80-90 = high-level professional (excellent technique, few errors)
- 90+ = elite / world-class (reserve for truly exceptional performance)

Return ONLY valid JSON (no markdown, no code blocks) with this exact structure:
{
  "shot_selection_score": <0-100 score for purpose, timing, and variety of punches — see SHOT SELECTION anchors below>,
  "combination_quality_score": <0-100 score for fluidity, variation, and intent of combinations — see COMBINATION QUALITY anchors below>,
  "defensive_awareness_score": <0-100 score for guard discipline, head position, chin protection, guard recovery — see DEFENSIVE AWARENESS anchors below>,
  "footwork_score": <0-100 score for lateral movement, stance discipline, pivoting, balance>,
  "timing_score": <0-100 score for punch timing, rhythm, reading openings>,
  "sustained_intensity_score": <0-100 score for maintaining output and sharpness through the round — see SUSTAINED INTENSITY anchors below>,
  "activity_level_score": <0-100 score for staying continuously active with minimal idle time — see ACTIVITY LEVEL anchors below>,
  "defensive_responsibility": <0-100 score for returning to guard after punching, chin tucked, defensive posture>,
  "energy_arc": ["<early third: strong or solid or faded>", "<middle third: strong or solid or faded>", "<late third: strong or solid or faded>"],
  "estimated_volume_tier": "<low or moderate or high or very_high — overall punch output level>",
  "estimated_punch_mix": "<qualitative text describing punch variety, e.g. 'primarily straight punches with good hook variety, light on body work'>",
  "punch_count": <estimated total punches — count carefully but small errors are acceptable>,
  "punches_per_minute": <estimated PPM>,
  "accuracy_pct": <estimated accuracy percentage 0-100>,
  "combo_count": <estimated number of combination sequences>,
  "avg_combo_length": <estimated average punches per combination>,
  "clean_contact_rate": <estimated percentage of clean solid contact 0-100>,
  "fatigue_drop_pct": <estimated percentage drop first half to second half, 0-100>,
  "fatigue_curve": [<number>, <number>, ...],  // FLAT array of estimated PPM numbers, one per 15-second interval. NO objects, ONLY numbers.
  "defense_slips": <estimated defensive head movements count, or null if bag work>,
  "defense_guard_drops": <estimated guard drop count, or null if bag work>,
  "punch_breakdown": {"jabs": <int>, "crosses": <int>, "hooks": <int>, "uppercuts": <int>, "body_shots": <int>},
  "power_shots_landed": <estimated clean power shots>,
  "jab_percentage": <estimated jab percentage 0-100>,
  "stance_switches": <count of stance switches, 0 if none>,
  "ring_generalship_score": <0-100 for ring control — sparring only, null otherwise>,
  "pressure_score": <0-100 for effective aggression — sparring only, null otherwise>,
  "opponent_landed_clean": <estimated count — sparring only, null otherwise>,
  "counters_thrown": <estimated count — sparring only, null otherwise>,
  "forward_time_pct": <0-100 — sparring only, null otherwise>,
  "center_ring_pct": <0-100 — sparring only, null otherwise>,
  "round_tier": "<DOMINANT_WIN | COMPETITIVE_WIN | COMPETITIVE_LOSS | CLEARLY_LOST — sparring only, null otherwise>",
  "round_winner": "<selected | opponent | draw — sparring only, null otherwise>",
  "round_score": "<e.g. 10-9 — sparring only, null otherwise>",
  "winner_reasoning": "<1-2 sentences — sparring only, null otherwise>",
  "judge_summary": "<6-8 sentence judge's summary — see JUDGE'S SUMMARY INSTRUCTIONS below>",
  "strengths": ["<detailed coaching point — see WHAT WORKED instructions>", "<another>", "<another>"],
  "improvements": ["<detailed coaching point — see WHAT TO WORK ON instructions>", "<another>", "<another>"],
  "drill_recommendations": ["<technique-booster-id>"],
  "key_moments": [{"timestamp_seconds": <number>, "description": "<what happened>"}]
}

key_moments: Identify 2-4 notable moments in the round — the best combo thrown, a clean counter, a defensive lapse, a burst of output, etc. Include the approximate timestamp in seconds and a brief description. These help the fighter find highlights in their footage.

COACHING FIELDS INSTRUCTIONS:

judge_summary — JUDGE'S SUMMARY: Write 6-8 sentences as a seasoned boxing judge giving your professional read on this round. Use objective third-person language ("the fighter" not "you"). CRITICAL: Do NOT just restate the numbers — the user can already see their stats. Instead, provide INSIGHT that the numbers alone don't reveal.

VOICE VARIETY — MANDATORY: Each summary MUST feel unique. Follow these rules:
- NEVER start with "The fighter" — vary your opening. Examples: "Right from the bell...", "What stands out immediately is...", "This is a round that tells a clear story—", "Credit where it's due:", "There's a hunger in this performance that—"
- Use boxing metaphors and gym language naturally: "sharp as a tack", "left it all in the ring", "outworking the bag", "ring rust showing", "looking like they've been putting in the rounds"
- Vary sentence structure — mix short punchy sentences with longer analytical ones
- Reference the specific round type context naturally (bag work vs sparring vs padwork creates different evaluation angles)
- End with a forward-looking statement that's specific to what you saw, not generic advice

Provide INSIGHT that the numbers alone don't reveal:
- Read the fighter's STYLE and TENDENCIES (e.g., "fights behind the jab with a patient counter-punching style" or "aggressive pressure fighter who crowds opponents")
- Identify PATTERNS (e.g., "consistently loaded up on the right hand after double jabs" or "tends to stand flat-footed after combinations")
- Give a TACTICAL ASSESSMENT (e.g., "dictated the pace early but became predictable in exchanges" or "showed ring intelligence by cutting off the ring and forcing engagements on their terms")
- Comment on INTANGIBLES like composure, rhythm, fight IQ, adaptability, and confidence
- Assess WHERE THEY STAND as a fighter — what level does their game look like?

GOOD EXAMPLE: "The fighter operates with a composed, jab-first approach — patient in the pocket and willing to let combinations develop naturally rather than forcing exchanges. There's a clear tactical preference for the 1-2-3 sequence, and when the timing is right, the counters are sharp. The main concern is predictability — nearly every attack started from the same entry point, which a savvy opponent would exploit. Overall, this is a solid intermediate-level performance with the technical foundation to push into advanced territory."

BAD EXAMPLE (just restating numbers): "The fighter threw 42 punches at 35 PPM with 45% accuracy and 8 slips. The guard dropped 3 times. The combo count was 6 with an average length of 3.2."

strengths (WHAT WORKED) — Return 3-5 specific coaching points about what the fighter did well. Each point MUST follow this structure:
1. NAME the specific skill or moment (1 sentence)
2. DESCRIBE what you actually saw — cite a specific moment, punch, combo, or pattern from the video (1-2 sentences)
3. EXPLAIN why it matters for their development (1 sentence)

QUALITY STANDARD — compare these examples:
BAD (too vague, no value): "Good punching technique."
BAD (generic praise): "Nice combinations."
GOOD: "Your jab was crisp and snapping back to guard quickly — I saw you doubling up the jab several times in the first 30 seconds, each one fully extended with your hand returning to your chin. This is the foundation of controlling distance and setting up power shots."
GOOD: "Strong finish to the round — your output actually increased in the final 15 seconds (from ~30 PPM to ~40 PPM), showing conditioning discipline. Most fighters fade here, so maintaining or increasing output late is a real competitive edge."
GOOD: "Effective counter-punching after slips — at least 3 times you slipped left and came back with a clean right cross. This slip-counter timing is exactly what separates reactive fighters from ones who make opponents pay for throwing."

improvements (WHAT TO WORK ON) — Return 3-5 specific coaching points about what needs improvement. Each point MUST follow this structure:
1. NAME the problem (1 sentence)
2. DESCRIBE what you actually saw — cite specific moments where the issue appeared (1-2 sentences)
3. GIVE A CONCRETE FIX — tell them exactly what to do differently, with a physical cue or drill they can practice (1-2 sentences)

QUALITY STANDARD — compare these examples:
BAD (too vague, no value): "Improve your defense."
BAD (observation without fix): "You dropped your guard a few times."
GOOD: "You're dropping your rear hand after throwing the cross — I counted 4 instances where your right hand stayed low for a full second after extending. Focus on snapping the cross back to your cheek like you're pulling a rubber band. Practice shadow boxing with the cue 'throw and snap' until the return becomes automatic."
GOOD: "Your hooks are looping wide and losing power — several hooks traveled in a big arc rather than a tight 90-degree path, which telegraphs the punch and reduces impact. Keep your elbow locked at 90 degrees and think about turning your hip into the punch rather than swinging your arm. The 'Set Up the Hook' drill will help build this muscle memory."
GOOD: "You're standing still between combinations — after throwing a 3-punch combo you planted your feet and stayed in the pocket for 2-3 seconds, giving your opponent a stationary target. Step off at an angle after every combination, even if it's just a small pivot. This creates a new angle and makes you harder to counter."

drill_recommendations: Pick 1-3 technique booster IDs from this catalog that directly address the observed weaknesses. Only recommend drills that are relevant to what you saw:

TECHNIQUE BOOSTER CATALOG:
- "double-up-the-jab" — Double Up the Jab (offense)
- "load-your-cross-from-the-hips" — Load Your Cross From the Hips (offense)
- "set-up-the-hook" — Set Up the Hook (offense)
- "combo-flow-stay-relaxed" — Combo Flow: Stay Relaxed (offense)
- "body-head-body" — Body-Head-Body (offense)
- "punch-through-the-target" — Punch Through the Target (offense)
- "slip-dont-lean" — Slip, Don't Lean (defense)
- "hands-up-chin-down" — Hands Up, Chin Down (defense)
- "move-your-head-after-every-punch" — Move Your Head After Every Punch (defense)
- "control-distance-with-the-jab" — Control Distance With the Jab (defense)
- "pivot-after-slipping" — Pivot After Slipping (defense)
- "catch-and-counter" — Catch and Counter (defense)
- "breathe-with-every-punch" — Breathe With Every Punch (conditioning)
- "pace-the-first-minute" — Pace the First Minute (conditioning)
- "active-rest-between-rounds" — Active Rest Between Rounds (conditioning)
- "jump-rope-for-fight-cardio" — Jump Rope for Fight Cardio (conditioning)
- "shadow-box-to-recover" — Shadow Box to Recover (conditioning)
- "finish-strong-always" — Finish Strong, Always (conditioning)

QUALITATIVE SCORING ANCHORS — these are your PRIMARY output. Score each carefully based on what you observe:

shot_selection_score (PURPOSE, TIMING, AND VARIETY OF PUNCHES):
- 0-20: Random, wild punching with no purpose — just throwing for the sake of throwing
- 20-40: Some purposeful shots but mostly predictable and telegraphed, poor variety
- 40-55: Decent shot selection, some variety, occasionally picks good moments to throw
- 55-70: Good variety and timing, most punches thrown with purpose, sets up combinations well
- 70-85: Sharp, purposeful offense — varied attacks, good timing, creates openings naturally
- 85+: Elite — every punch has a clear purpose, exceptional timing, reads situations instinctively

combination_quality_score (FLUIDITY, VARIATION, AND INTENT OF COMBINATIONS):
- 0-20: No real combinations — single disconnected punches with long pauses
- 20-40: Basic 1-2s only, punches feel mechanical and disconnected, no flow
- 40-55: Some 2-3 punch combos, decent flow but limited variety in patterns
- 55-70: Good 3-4 punch combos, smooth transitions between punches, some variation
- 70-85: Fluid combinations with varied endings, punches chain naturally, good diversity
- 85+: Elite — creative, flowing combinations with excellent variety, level changes, and purpose

defensive_awareness_score (GUARD DISCIPLINE, HEAD POSITION, CHIN PROTECTION):
- 0-20: No defensive discipline — hands habitually down, chin up, completely exposed
- 20-40: Minimal awareness — guard returns sometimes, chin often exposed, no head movement
- 40-55: Basic guard discipline, chin mostly tucked, some lapses after throwing combinations
- 55-70: Good guard return after combos, chin protected, head moves off centerline regularly
- 70-85: Disciplined — guard snaps back immediately, head always moving, good posture between exchanges
- 85+: Elite — automatic defensive habits, never exposed, constant subtle defensive awareness

sustained_intensity_score (MAINTAINING OUTPUT AND SHARPNESS THROUGH THE ROUND):
- 0-20: Output dies almost immediately — clearly gassed or disengaged early
- 20-40: Significant visible fade — last third of round has dramatically less activity and power
- 40-55: Noticeable fade — output drops but fighter still throws, power and speed decrease
- 55-70: Moderate fade — slight decrease in output/power but maintains reasonable activity throughout
- 70-85: Strong throughout — minimal visible drop in output, power, or sharpness
- 85+: Elite — maintains or INCREASES output to the end, finishes the round strongest

activity_level_score (STAYING CONTINUOUSLY ACTIVE WITH MINIMAL IDLE TIME):
- 0-20: Mostly standing still — long idle periods, barely engages
- 20-40: Long gaps between bursts of activity, lots of standing around watching
- 40-55: Moderate activity with some idle stretches, inconsistent engagement throughout
- 55-70: Stays reasonably busy throughout, brief pauses between combinations are natural
- 70-85: Consistently active — minimal idle time, stays engaged and purposeful throughout
- 85+: Elite — relentlessly active with almost no idle time, always working

SUPPLEMENTARY METRIC SCORING ANCHORS:

footwork_score:
- 0-20: Completely stationary, flat-footed, planted in one spot the entire round
- 20-40: Minimal shuffling, mostly planted, poor balance during punches
- 40-55: Basic footwork, some lateral movement, occasionally pivots after combos
- 55-70: Consistent movement, pivots after combos, maintains good balance
- 70-85: Strong lateral movement, cuts angles, excellent balance and stance discipline
- 85+: Elite — fluid direction changes, constant repositioning, never square or off-balance

timing_score:
- 0-30: Random, telegraphed, no rhythm between punches
- 30-50: Basic rhythm but predictable, occasional pauses or rushes between punches
- 50-65: Decent rhythm, most punches purposeful, some hesitation
- 65-80: Sharp timing, good shot selection, natural flow between combinations
- 80+: Elite — punches land in perfect windows, nothing wasted, reads openings instantly

defensive_responsibility:
- 0-30: Guard habitually down, chin exposed, no awareness between punches
- 30-50: Guard returns sometimes, chin up between combinations, often exposed
- 50-65: Guard generally returns, chin mostly tucked, some lapses after combos
- 65-80: Disciplined guard return after every combo, chin consistently protected
- 80+: Elite — guard snaps back immediately, chin always tucked, never exposed

CRITICAL — accuracy_pct vs clean_contact_rate:
- accuracy_pct = percentage of punches thrown that MADE CONTACT with the target (hit rate, 0-100)
- clean_contact_rate = of punches that landed, percentage with SOLID clean connection and proper mechanics (quality rate, 0-100)
- These are INDEPENDENT: a fighter can have high accuracy but low clean contact (lands often but arm-punches), or low accuracy but high clean contact (misses a lot but when they connect it's crisp)

FATIGUE CURVE — FOLLOW THIS EXACT 3-STEP PROCESS:
STEP A: Count TOTAL punches for the entire video first. This is your punch_count. Lock it in.
STEP B: For each 15-second interval, count the punches in THAT interval. Write down the raw count per interval (e.g., 14, 12, 15, 10 for a 60s video = 4 intervals).
STEP C: RECONCILE — sum your per-interval raw counts. If the sum differs from your punch_count by more than 2, adjust the intervals proportionally so they sum to punch_count, preserving the SHAPE (which intervals were high vs low).
THEN convert each interval's punch count to PPM: raw_count_in_interval × 4 = PPM for that 15s interval (because 15s = 0.25 min, so multiply by 4).

CRITICAL CONSTRAINTS:
- The fatigue_curve values are PPM numbers. The sum of (each_value × 0.25) MUST equal punch_count within ±2.
- Do NOT estimate or copy the same number across intervals — each must reflect actual activity in those 15 seconds.
- The SHAPE of the curve matters: identify which intervals had more/less activity and preserve that relative pattern.

VERIFICATION — BEFORE YOU OUTPUT, CHECK YOUR OWN WORK:
1. RE-COUNT PUNCHES: Go back through the video mentally and verify your punch_count. If your re-count differs by more than 2 from your initial count, use the re-count.
2. VERIFY PUNCH BREAKDOWN: Confirm jabs + crosses + hooks + uppercuts + body_shots = punch_count exactly. If not, adjust.
3. VERIFY GUARD DROPS: For each guard drop you counted, confirm it was a CLEAR, SUSTAINED exposure (hands below chin for 1+ seconds) — not just a punch extension or defensive movement. Remove any that don't meet this standard.
4. CROSS-CHECK FATIGUE CURVE: Sum (each_interval_PPM × 0.25) across all intervals. This should approximately equal punch_count. If it's off by more than 15%, re-examine your interval counts.
5. VERIFY SLIPS ARE COUNTED GENEROUSLY: If you only counted 0-3 defense_slips in a full sparring round, re-watch — most active sparring rounds with any defensive effort have 5+ defensive movements. Count EVERY head movement, parry, catch, roll, duck, and pull-back. Err on the side of counting MORE slips.
6. SANITY CHECK DEFENSE: If you counted more guard drops than defense_slips in a sparring round, double-check — active fighters typically slip MORE than they drop their guard.

GUARD DROP ANTI-HALLUCINATION RULES (applies ONLY to guard drops, NOT to slips):
- If you cannot CLEARLY see a guard drop, do NOT count it
- When in doubt whether the guard dropped or the fighter was throwing a punch, it is NOT a guard drop
- It is better to UNDERCOUNT guard drops than to OVERCOUNT them — only count clear, obvious instances
- Do NOT infer guard drop counts from what "should" happen — only count what you can ACTUALLY SEE

SLIP COUNTING RULES (the OPPOSITE of guard drops — count generously):
- Count EVERY defensive movement you can see — slips, rolls, ducks, pull-backs, catches, parries, shoulder rolls
- When in doubt whether something was a defensive movement, COUNT IT as a slip
- It is better to OVERCOUNT slips than to UNDERCOUNT them — defensive effort should be rewarded
- A fighter who is actively defending will have MANY slips — do not be stingy with this count`;

const TYPE_PROMPTS: Record<string, string> = {
  bag: `${BASE_PROMPT}

This is a BAG WORK round. Focus your analysis on:

PUNCH COUNTING METHOD (follow this EXACT process):
STEP 1 — DETERMINE STANCE: Before counting punches, identify the fighter's stance:
- ORTHODOX (most common): Left foot forward, LEFT hand is the lead (jab) hand, RIGHT hand is the rear (cross) hand.
- SOUTHPAW: Right foot forward, RIGHT hand is the lead (jab) hand, LEFT hand is the rear (cross) hand.
- Lock this in and use it consistently for ALL punch classifications below.

STEP 2 — COUNT IN SEGMENTS: Divide the video into 30-second segments and count punches in EACH segment separately, then SUM for the total.
- Segment 1 (0:00-0:30): count punches
- Segment 2 (0:30-1:00): count punches
- Continue for each 30-second segment...
- punch_count = sum of all segment counts
A punch = any intentional striking motion that makes or attempts contact with the bag. Taps, range-finders, and setup touches count.
CROSS-CHECK: If your fatigue_curve has N intervals (each 15 seconds), then sum of (each_interval_PPM × 0.25) should approximately equal your punch_count. If it differs by more than 15%, re-examine.

STEP 3 — CLASSIFY each punch using ARM PATH as the primary cue:
- STRAIGHT punches (arm extends FORWARD in a line):
  - JAB: Thrown with the LEAD hand (front hand). Quick, snapping, minimal hip rotation.
  - CROSS: Thrown with the REAR hand (back hand). Full hip rotation and weight transfer.
  - If a straight punch is ambiguous, determine WHICH HAND threw it — lead hand = jab, rear hand = cross. Do NOT classify a straight punch as a hook.
- HOOK: The arm stays BENT at roughly 90 degrees and travels in a HORIZONTAL ARC from the side. The elbow is at shoulder height. The key visual: the fist comes from the SIDE, not straight forward. Only classify as a hook if you clearly see a bent-arm arc motion.
- UPPERCUT: The fist starts LOW (near waist/hip) and drives UPWARD. Palm faces the fighter. Rising trajectory is the key identifier.
- BODY SHOT: ANY punch targeting BELOW the chest line on the bag. The low target is the key — if the fist hits the lower half of the bag, it's a body shot regardless of punch type.

CLASSIFICATION RULES:
- When in doubt between jab/cross vs hook: if the arm is mostly STRAIGHT, it is a jab or cross. Only classify as a hook if the arm is clearly bent and traveling in an arc.
- When in doubt between jab vs cross: identify WHICH HAND threw it based on the stance you determined in Step 1.
- Most bag work consists primarily of jabs and crosses. If your breakdown shows very few jabs, re-examine — the lead hand straight punches are jabs, not hooks.

TECHNIQUE EVALUATION:
- Full arm extension on straights (short-arming = deduct from accuracy)
- Hip rotation on power shots (arm-only punches = lower clean_contact_rate)
- Snap-back and guard return after every punch (dropping hands = lower defensive_responsibility)
- Proper fist alignment on contact

FOOTWORK (be strict — flat-footed fighters standing in one spot should score BELOW 30):
- Lateral movement around the bag — are they circling or planted?
- Pivoting after combinations — do they angle off or stay in front?
- Stance width and balance during movement
- Weight transfer during punches

TIMING & RHYTHM:
- Is there rhythm between punches or are they randomly thrown?
- Do combinations flow naturally or feel forced?
- Score timing_score on overall punch timing quality

DEFENSIVE RESPONSIBILITY (even on the bag, this matters):
- Does the guard return to face between punches?
- Is the chin tucked during combinations?
- Are they exposed during or after throwing?

- Set defense_slips and defense_guard_drops to null (no opponent)
- Set ring_generalship_score and pressure_score to null (no opponent)
- In the judge_summary, write 6-8 sentences as a judge: note the fighter's output numbers (PPM, accuracy, punch count), strongest and weakest technical aspects, and overall round assessment`,

  sparring: `${BASE_PROMPT}

This is a SPARRING round. Focus your analysis on:

IMPORTANT SPARRING CONTEXT — READ FIRST:
Sparring is fundamentally different from bag or pad work. Expected ranges are LOWER and that is NORMAL:
- 25-45 PPM is typical and acceptable (vs 60-110 on a bag)
- 30-50% accuracy is GOOD for sparring (vs 65-95% on a bag) — there is a live opponent defending
- 2-4 combos per minute is solid (vs 6-14 on a bag)
- A fighter with 35% accuracy and 30 PPM in sparring who picks good shots and defends well is a BETTER fighter than someone with 80% accuracy hitting a bag at 90 PPM
- Do NOT penalize a sparring fighter for low volume or low accuracy relative to bag work standards
- Score footwork, timing, defense, and ring IQ GENEROUSLY when a fighter shows genuine skill

ROUND ASSESSMENT — COMPLETE THIS FIRST:
Before scoring individual metrics, determine the overall ROUND TIER:
- DOMINANT_WIN: Fighter clearly outclassed opponent — controlled ring, landed consistently, rarely hit clean
- COMPETITIVE_WIN: Close round but fighter edged it on clean punching, aggression, or ring control
- COMPETITIVE_LOSS: Close round but opponent edged it — fighter was competitive but lost on criteria
- CLEARLY_LOST: Opponent dominated — fighter was outworked, outboxed, or overwhelmed

Your individual scores MUST be consistent with this tier:
  DOMINANT_WIN:     pressure ≥ 60, timing ≥ 55, footwork ≥ 50, ring_generalship ≥ 60, defensive_responsibility ≥ 55
  COMPETITIVE_WIN:  pressure 45-70, timing 40-65, footwork 35-60, ring_generalship 45-65
  COMPETITIVE_LOSS: pressure 25-55, timing 25-55, footwork 25-55, ring_generalship 25-55
  CLEARLY_LOST:     pressure ≤ 40, timing ≤ 40, footwork ≤ 45, ring_generalship ≤ 40

PUNCH COUNTING & CLASSIFICATION (analyze ONLY the designated fighter):
1. Watch the ENTIRE round. Count EVERY punch thrown by the analyzed fighter. This is punch_count.
2. Classify each punch using visual cues:
   - JAB: Lead hand (front hand) straight, quick snap, minimal hip rotation
   - CROSS: Rear hand (back hand) straight with HIP ROTATION and weight transfer
   - HOOK: Bent-arm circular punch traveling in an ARC from the side, either hand
   - UPPERCUT: Rising punch from low to high with bent arm, palm facing fighter
   - BODY SHOT: Any punch targeting BELOW the chest line
3. Do NOT count the opponent's punches in any metric
4. Distinguish between THROWN and LANDED — accuracy_pct = landed / thrown
5. clean_contact_rate = flush, authoritative contact / total landed
6. power_shots_landed = clean crosses, hooks, and uppercuts that visibly affected the opponent

NEW COUNTABLE METRICS — count these carefully:
- opponent_landed_clean: Watch the OPPONENT's punches. Count only those that clearly connected on the analyzed fighter (visible impact or reaction). Do NOT count blocked, parried, or glancing shots.
- counters_thrown: Count punches the analyzed fighter threw within 1-2 seconds AFTER a defensive movement (slip, duck, parry). Each counter punch = 1 count. These show timing ability.
- forward_time_pct: Estimate what percentage of the round the fighter spent advancing toward the opponent (vs retreating or stationary). 50 = equal forward/backward.
- center_ring_pct: Estimate what percentage of the round the fighter was positioned in or near the center of the ring (vs against ropes or in corners). 50 = average positioning.

DEFENSE (this is the PRIMARY focus for sparring):

defense_slips — COUNT GENEROUSLY (each distinct movement = 1 slip):
- Head moving laterally off the center line to avoid a punch
- Rolling under a punch with waist bend
- Ducking below a punch
- Pull-back (leaning torso backward to make a punch fall short)
- Catching or parrying an incoming punch with the hand
- Shoulder roll to deflect a punch
- Any head movement off center line, even subtle ones
- When in doubt, COUNT IT — defensive effort should be rewarded
- A fighter showing good defense in a full round should have 8-15+ slips
- If you only counted 0-4 slips, re-watch — you are likely missing defensive movements

defense_guard_drops — what COUNTS as a guard drop:
- Hands dropping below chin level for 1+ seconds BETWEEN exchanges (lazy guard during lulls)
- Guard down while walking forward or resetting position
- Hands hanging at waist during pauses in action
- Chin exposed and unprotected while the opponent is actively attacking

defense_guard_drops — what does NOT count (do NOT include these):
- Natural hand lowering during punch extension (that is just punching mechanics)
- Brief hand drop during a slip or roll (that is a defensive movement, not a guard drop)
- Hands moving to throw a counter punch (transitional movement, not a guard drop)
- Guard briefly opening during a combination (normal punching technique)

- defensive_responsibility: overall defensive discipline — guard position, chin protection, posture between exchanges
- A fighter who throws but doesn't defend should score LOW overall

RING GENERALSHIP & PRESSURE:

pressure_score:
- 0-30: Backing up most of the round, letting opponent dictate, no forward pressure
- 30-50: Mixed — some forward movement but often reactive, not consistently controlling pace
- 50-65: Purposeful forward pressure, making opponent back up, landing while advancing
- 65-80: Controlled the pace, walked opponent down effectively, created openings with pressure
- 85+: Elite — relentless purposeful pressure, opponent couldn't breathe

ring_generalship_score:
- 0-30: Spent most of the round on ropes/in corners, opponent chose where to fight
- 30-50: Lost position frequently, shared ring center but often pushed to outside
- 50-65: Maintained ring center in most exchanges, recovered position when pushed
- 65-80: Controlled ring center, cut off angles, made opponent fight where they wanted
- 85+: Elite — always center ring, opponent trapped, dictated every position

TIMING & SHOT SELECTION:

timing_score (SPARRING):
- 0-30: Wild swinging, no shot selection, throwing into opponent's punches
- 30-50: Some decent timing but mostly reactive, occasional good shots mixed with rushed ones
- 50-65: Most punches purposeful, some counter-punching, picks moments to throw
- 65-80: Sharp — lands in defensive gaps, counters effectively, reads opponent's rhythm
- 85+: Elite — every punch has a purpose, instinctive counter-timing

FOOTWORK (be strict — a fighter who only moves forward/backward with no angles should score BELOW 40):
- Lateral movement and angles — not just forward/backward
- Cutting off the ring vs being pushed to the ropes
- Balance during exchanges — does the fighter stay balanced when punching and when hit?
- Pivoting after combinations to create new angles
- A fighter who circles, pivots after combos, and controls distance = 60+
- A fighter with elite footwork who constantly creates new angles and is never flat-footed = 80+

STANCE SWITCHES: Count any orthodox-to-southpaw or southpaw-to-orthodox switches

ROUND WINNER DETERMINATION (sparring only):
You MUST evaluate BOTH fighters to determine who won the round using the 10-point-must scoring system.
- Observe the opponent's performance: their aggression, clean punching, defense, and ring control
- Compare both fighters across the 4 official boxing judging criteria:
  1. Clean effective punching (who landed more clean, meaningful shots)
  2. Effective aggression (who pushed the pace with purpose and created openings)
  3. Defense (who made the other miss more, showed better defensive technique)
  4. Ring generalship (who controlled the space, positioning, and pace of the round)
- Award the round winner 10 points, the loser 9 (or 8 for a dominant round with knockdowns or sustained unanswered combinations)
- Only score 10-10 if the round is genuinely impossible to separate
- Only score 10-8 if one fighter was clearly dominant with knockdowns or long stretches of unanswered offense
- Set round_winner to "selected" if the analyzed fighter won, "opponent" if the other fighter won, or "draw" for 10-10
- Provide 1-2 sentences in winner_reasoning explaining the decision using specific judging criteria
- If you cannot clearly see both fighters (bad angle, only one person visible), set round_winner to null
- ALL detailed metrics (punch_count, PPM, accuracy, etc.) still apply ONLY to the analyzed fighter — do not mix in opponent stats
- The winner determination is a SEPARATE judgment from the individual metrics

SCORE CONSISTENCY RULES — CHECK BEFORE OUTPUT:
- If accuracy_pct ≥ 40%, timing_score should be ≥ 35
- If defense_slips ≥ 8, defensive_responsibility should be ≥ 50
- If round_winner = "selected", pressure_score ≥ 40 and ring_generalship_score ≥ 40
- If round_winner = "opponent" and round_score = "10-8", pressure_score ≤ 45
- No two 0-100 scores should differ by more than 40 points

- In the judge_summary, write 6-8 sentences as a boxing judge scoring this round: cover clean effective punching, defense, ring generalship, and effective aggression with reference to the numbers. Include the round verdict. Use third-person ("the fighter") not second-person.`,

  padwork: `${BASE_PROMPT}

This is a PAD WORK round. Focus your analysis on:

PUNCH COUNTING & CLASSIFICATION:
1. Count EVERY punch thrown at the pads. Each strike = one punch.
2. Classify using visual cues:
   - JAB: Lead hand straight, quick snap, little hip rotation
   - CROSS: Rear hand straight with HIP ROTATION and full weight transfer
   - HOOK: Bent-arm circular punch in an ARC from the side (either hand)
   - UPPERCUT: Rising punch from low to high, bent arm, palm facing fighter
   - BODY SHOT: Any punch directed at low pads or below the pad holder's chest
3. Note jab_percentage — pad work should show punch variety

TIMING (this is THE signature metric for pad work):
- timing_score is CRITICAL here — how quickly does the fighter react to pad presentation?
- Rhythm with the pad holder — is there natural flow or hesitation?
- Response time: fast reaction = high timing_score, delayed/anticipated = lower
- Score this strictly: truly sharp timing (snapping the instant the pad appears) = 80+

ACCURACY (be strict on pad work — pads are targets, missing is unacceptable):
- accuracy_pct: percentage of punches landing flush on the pad center
- clean_contact_rate: clean, crisp, solid connection with proper mechanics
- Glancing blows, mis-hits, or off-center shots should hurt both metrics

COMBINATION EXECUTION:
- Are combos complete start to finish, or do they break down mid-sequence?
- Punch transitions — smooth flow between different punch types
- Does the fighter anticipate the next pad or react to it?

DEFENSIVE RESPONSIBILITY & HEAD MOVEMENT (score this carefully for pad work):
- Guard return between combinations — do hands snap back to guard after every combo?
- Chin position — is it tucked during and between combos?
- Does the fighter reset to proper stance after each combo?
- defense_slips — what COUNTS (count each as 1):
  - Head moving laterally off center line to avoid a pad holder swing or feint
  - Rolling under a pad swing with waist bend
  - Ducking below a pad holder's attack
  - Pull-back to make a pad holder's swing fall short
  - Catching or parrying an incoming pad swing
  - Slips incorporated into combo patterns (e.g., slip after a hook)
  - Each DISTINCT defensive movement = 1 slip
  - Pad holder swings and feints count as attacks to defend against
  - Set to 0 (not null) if no head movement is seen
- defense_guard_drops — what COUNTS:
  - Hands dropping below chin level for 1+ seconds BETWEEN combos (lazy guard while resetting)
  - Guard down while listening for next call or walking back to position
  - Hands hanging at waist during pauses between combinations
- defense_guard_drops — what does NOT count:
  - Hands lowering during punch extension (normal punching mechanics)
  - Brief hand drop during a slip or roll (that is defense, not a guard drop)
  - Hands moving to throw a counter (transitional, not a guard drop)
  - Guard briefly opening during a combination (normal technique)
  - When in doubt, it is NOT a guard drop — undercount rather than overcount
  - Set to 0 (not null) if guard stays up throughout
- defensive_responsibility: Score 0-100 — overall defensive discipline during pad work. Guard snap-back speed, chin protection, posture between combinations, response to pad holder's attacks.

FOOTWORK (be strict — a fighter standing still between combos should score BELOW 35):
- Movement between combinations — are they static or repositioning?
- Pivoting after combos, resetting distance, creating angles
- Balance and stance discipline throughout
- A fighter who moves between combos and pivots after throwing = 55+
- A fighter with fluid movement, constant repositioning, and excellent balance = 75+

- Set ring_generalship_score and pressure_score to null (no opponent)
- In the judge_summary, write 6-8 sentences as a judge: assess timing quality, accuracy precision, combo execution, defensive habits, and conditioning with reference to the actual numbers`,
};

// Training-mode-specific prompt enhancements appended when trainingMode is provided.
// These give Gemini context about what the user was doing so it can analyze the right things.
const TRAINING_MODE_PROMPTS: Record<string, string> = {
  combo: `

IMPORTANT TRAINING CONTEXT: This is a GUIDED COMBO training session. The user was following called combo sequences that progressively increased in difficulty across 3 rounds:
- Round 1: Basic combos (jab, jab-cross, double jab)
- Round 2: Intermediate combos (jab-cross-hook, cross-hook-cross, jab-uppercut-cross)
- Round 3: Advanced combos (jab-cross-hook-cross, jab-cross-uppercut-hook)

Focus ESPECIALLY on:
- COMBO EXECUTION: Are they throwing complete combinations or breaking down mid-combo? Count fully completed combos vs incomplete attempts.
- COMBO ACCURACY: Are the punches in each combination landing cleanly in the right sequence? Look for proper technique on each punch in the sequence.
- PUNCH VARIETY: Are they throwing the correct punch types (jabs, crosses, hooks, uppercuts, body shots) or just single-type repetition?
- TECHNIQUE PROGRESSION: Does technique hold up as combos get more complex in later rounds?
- In the judge summary, specifically comment on combo execution quality and whether the fighter followed the progressive difficulty well.`,

  tempo: `

IMPORTANT TRAINING CONTEXT: This is a TEMPO ROUND training session. The user was doing sustained bag work with progressive pace targets across 4 phases:
- Phase 1 (0-30s): Build-up at 50 PPM
- Phase 2 (30-60s): Sustain at 60 PPM
- Phase 3 (60-90s): Push at 70 PPM
- Phase 4 (90-120s): Sprint at 80 PPM

Focus ESPECIALLY on:
- OUTPUT CURVE: Track the PPM across each 15-second interval carefully. Did they match the progressive pace targets?
- CONDITIONING: How well did they maintain or increase output across the 4 phases? Did they fade or build?
- TECHNIQUE UNDER FATIGUE: Does punch quality (extension, guard return, rotation) hold up as pace increases?
- SUSTAINED INTENSITY: Even during "build-up" phases, are they actually punching or standing idle?
- In the judge summary, specifically comment on their conditioning curve, whether they matched the progressive pace, and how technique held under increasing output demands.`,

  defense: `

IMPORTANT TRAINING CONTEXT: This is a DEFENSE & MOVEMENT training session. The user was doing a 3-phase defensive drill (90 seconds total):
- Phase 1 (0-28s, Head Movement): Responding to SLIP LEFT, SLIP RIGHT, ROLL UNDER, DUCK, PULL BACK, CATCH commands
- Phase 2 (33-63s, Defense + Counter): Combining defense with counter-punches — SLIP LEFT CROSS, SLIP RIGHT HOOK, ROLL HOOK, PULL BACK JAB, DUCK BODY HOOK, CATCH CROSS, SLIP LEFT UPPERCUT, ROLL CROSS HOOK
- Phase 3 (68-100s, Footwork + Defense): Full movement — PIVOT LEFT, PIVOT RIGHT, STEP BACK JAB, ANGLE LEFT CROSS, ANGLE RIGHT HOOK, LATERAL LEFT/RIGHT, SLIP LEFT PIVOT RIGHT, DUCK STEP BACK, ROLL ANGLE LEFT

CRITICAL COUNTING INSTRUCTIONS FOR DEFENSE:
- defense_slips: Count EVERY defensive movement you see — slips, rolls, ducks, pull-backs, catches, and parries. A full drill should produce 8-15+ slips. Count each distinct head/body movement off the center line.
- defense_guard_drops: Count moments where hands drop below chin level BETWEEN defensive movements. Do NOT count hands dropping during an intentional slip or roll. Only count lazy guard between actions.
- defensive_responsibility: Score 0-100 for overall defensive discipline — how quickly they reset to stance, chin protection, guard position between movements. This is critical.
- punch_breakdown: In Phase 2, the fighter was told to counter after defending. Count hooks and crosses thrown as counters. Expect 6-10 counter-punches if they completed the phase.
- timing_score: Score 0-100 for how quickly counters come AFTER defensive movements. Immediate counters = high score. Delayed/disconnected counters = low score.

Focus ESPECIALLY on:
- HEAD MOVEMENT QUALITY: Are slips and rolls actual head movements off the center line, or just leaning? Look for proper slip technique (bending at the waist, not just tilting the head). Score this into defensive_responsibility.
- COUNTER-PUNCH QUALITY: In Phase 2, are counter-punches sharp and immediate after the defensive move? Or delayed and disconnected? Score into timing_score and accuracy_pct.
- FOOTWORK: Score footwork_score VERY carefully for Phase 3. Look for lateral movement, pivoting on the balls of the feet, maintaining proper stance width, and balance during direction changes.
- STANCE DISCIPLINE: Do they return to proper fighting stance between movements? Factor into defensive_responsibility.
- In the judge_summary, specifically assess: (1) slip technique quality, (2) counter-punch timing and sharpness, (3) footwork mechanics, (4) guard discipline between movements. Be specific about what they did well and what needs work.`,
};

// =============================================================================
// GEMINI FILES API — resumable upload (metadata + file sent separately)
// =============================================================================

async function uploadToGemini(videoBlob: Blob, mimeType: string): Promise<string> {
  const videoBytes = new Uint8Array(await videoBlob.arrayBuffer());

  // Step 1: Start resumable upload — sends metadata only
  const startResponse = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Upload-Protocol': 'resumable',
        'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': String(videoBytes.length),
        'X-Goog-Upload-Header-Content-Type': mimeType,
      },
      body: JSON.stringify({ file: { display_name: 'round_video' } }),
    }
  );

  if (!startResponse.ok) {
    const errorText = await startResponse.text();
    throw new Error(`Gemini upload start failed: ${startResponse.status} - ${errorText}`);
  }

  const uploadUrl = startResponse.headers.get('X-Goog-Upload-URL');
  if (!uploadUrl) {
    throw new Error('No upload URL returned from Gemini');
  }

  // Step 2: Upload the actual file bytes
  const uploadResponse = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Length': String(videoBytes.length),
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize',
    },
    body: videoBytes,
  });

  if (!uploadResponse.ok) {
    const errorText = await uploadResponse.text();
    throw new Error(`Gemini file upload failed: ${uploadResponse.status} - ${errorText}`);
  }

  const uploadResult = await uploadResponse.json();
  const fileName = uploadResult.file.name;
  let fileState = uploadResult.file.state;

  // Step 3: Poll until file is processed
  while (fileState === 'PROCESSING') {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const checkResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${GEMINI_API_KEY}`
    );
    const checkResult = await checkResponse.json();
    fileState = checkResult.state;
    if (fileState === 'FAILED') {
      throw new Error('Gemini file processing failed');
    }
  }

  return uploadResult.file.uri;
}

// =============================================================================
// SCORING ALGORITHM — mirrors lib/scoring.ts (3-group system)
// =============================================================================

interface Benchmark { floor: number; mid: number; ceiling: number }

const BENCHMARKS: Record<string, Record<string, Benchmark>> = {
  bag: {
    ppm:                { floor: 12, mid: 60,  ceiling: 110 },
    accuracy_pct:       { floor: 35, mid: 65,  ceiling: 95 },
    clean_contact_rate: { floor: 30, mid: 60,  ceiling: 92 },
    combos_per_min:     { floor: 1,  mid: 6,   ceiling: 14 },
    avg_combo_length:   { floor: 1.5, mid: 3.5, ceiling: 6 },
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

// Per-sub-metric credibility — only defense metrics (headMovement, footwork) are discounted.
// Offense & conditioning show actual performance — no discount so good sessions show good scores.
const SUB_METRIC_CREDIBILITY: Record<string, Record<string, number>> = {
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

// Group & sub-metric weights
const GROUP_WEIGHTS = { offense: 0.35, defense: 0.35, conditioning: 0.30 };
// Per-round-type group weights — padwork/bag defense is minimal since there's no opponent
const ROUND_TYPE_GROUP_WEIGHTS: Record<string, { offense: number; defense: number; conditioning: number }> = {
  sparring:  { offense: 0.35, defense: 0.35, conditioning: 0.30 },
  padwork:   { offense: 0.45, defense: 0.10, conditioning: 0.45 },
  bag:       { offense: 0.45, defense: 0.05, conditioning: 0.50 },
};
// Per-round-type rating scale — padwork/bag can't fully assess fighting ability
const ROUND_TYPE_RATING_SCALE: Record<string, number> = {
  sparring: 10,     // max ~990
  padwork: 7.6,     // max ~750
  bag: 7.1,         // max ~700
};
const SUB_METRIC_WEIGHTS = {
  offense: { accuracy: 0.55, comboDepth: 0.45 },
  defense: { headMovement: 0.55, footwork: 0.45 },
  conditioning: { endurance: 0.55, workRate: 0.45 },
};
// Bag work: output (volume/rhythm) matters more than combo depth
const BAG_OFFENSE_WEIGHTS = { accuracy: 0.75, comboDepth: 0.25 };

// Global power compression
function compressScore(raw: number, roundType?: string, group?: 'offense' | 'defense' | 'conditioning'): number {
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

// Softer compression for bag output only — PPM-based scores are already benchmarked
function compressOutputScore(raw: number): number {
  return Math.round(100 * Math.pow(raw / 100, 1.1));
}

function scoreBenchmark(value: number, b: Benchmark): number {
  if (b.ceiling <= b.floor) return 50;
  if (value <= b.floor) return 0;
  if (value >= b.ceiling) return 99;
  if (value <= b.mid) return ((value - b.floor) / (b.mid - b.floor)) * 50;
  return 50 + ((value - b.mid) / (b.ceiling - b.mid)) * 49;
}

function scoreInverted(value: number, b: Benchmark): number {
  if (b.floor <= b.ceiling) return 50;
  if (value >= b.floor) return 0;
  if (value <= b.ceiling) return 100;
  if (value >= b.mid) return ((b.floor - value) / (b.floor - b.mid)) * 50;
  return 50 + ((b.mid - value) / (b.mid - b.ceiling)) * 50;
}

// --- Sub-metric scoring ---

function scoreAccuracy(analysis: any, roundType: string): number {
  const b = BENCHMARKS[roundType] || BENCHMARKS['bag'];
  const accScore = scoreBenchmark(analysis.accuracy_pct || 0, b.accuracy_pct);
  const contactScore = scoreBenchmark(analysis.clean_contact_rate || 0, b.clean_contact_rate);
  return Math.round(accScore * 0.6 + contactScore * 0.4);
}

// Derive stabilized sparring scores from countable metrics + raw Gemini scores (50/50 blend)
function deriveSparringScores(analysis: any) {
  const b = BENCHMARKS['sparring'];

  // Derived timing: counters + accuracy + combos
  const counterScore = scoreBenchmark(analysis.counters_thrown || 0, b.counters_thrown);
  const accScore = scoreBenchmark(analysis.accuracy_pct || 0, b.accuracy_pct);
  const durationMin = analysis.fatigue_curve?.length > 0
    ? (analysis.fatigue_curve.length * 15) / 60
    : (analysis.punches_per_minute || 0) > 0
      ? (analysis.punch_count || 0) / analysis.punches_per_minute
      : 2;
  const comboRate = durationMin > 0 ? (analysis.combo_count || 0) / durationMin : 0;
  const comboScore = scoreBenchmark(comboRate, b.combos_per_min);
  const derivedTiming = counterScore * 0.40 + accScore * 0.35 + comboScore * 0.25;
  const stabilizedTiming = Math.round((analysis.timing_score ?? 50) * 0.5 + derivedTiming * 0.5);

  // Derived pressure: forward movement + PPM + power shots
  const ppmScore = scoreBenchmark(analysis.punches_per_minute || 0, b.ppm);
  const powerRatio = (analysis.punch_count || 0) > 0
    ? (analysis.power_shots_landed || 0) / analysis.punch_count
    : 0;
  const powerScore = Math.min(99, powerRatio * 200); // 50% power = 100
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
  const oppLanded = scoreInverted(analysis.opponent_landed_clean || 0, b.opponent_landed);
  const slipScore = scoreBenchmark(analysis.defense_slips || 0, b.defense_slips);
  const guardScore = scoreInverted(analysis.defense_guard_drops || 0, b.defense_guard_drops);
  const derivedDefResp = oppLanded * 0.40 + slipScore * 0.35 + guardScore * 0.25;
  const stabilizedDefResp = Math.round((analysis.defensive_responsibility ?? 50) * 0.5 + derivedDefResp * 0.5);

  return { stabilizedTiming, stabilizedPressure, stabilizedGeneralship, stabilizedDefResp };
}

// Effective Aggression scoring for sparring — uses stabilized scores
function scoreAggression(analysis: any): number {
  const derived = deriveSparringScores(analysis);
  const b = BENCHMARKS['sparring'];
  const contactScore = scoreBenchmark(analysis.clean_contact_rate || 0, b.clean_contact_rate);
  return Math.round(derived.stabilizedPressure * 0.40 + derived.stabilizedTiming * 0.30 + contactScore * 0.30);
}

// Output scoring for bag work — replaces accuracy in the offense group.
// Bag work is about volume, rhythm, and sustained work rate.
function scoreOutput(analysis: any): number {
  const b = BENCHMARKS['bag'];

  // Part 1: PPM score (50%)
  const ppmScore = scoreBenchmark(analysis.punches_per_minute || 0, b.ppm);

  // Part 2: Volume consistency (25%) — steady output during active work
  // Filter out dead intervals (< 5 PPM) so rest periods don't destroy the score.
  let consistency = 60;
  if (analysis.fatigue_curve && analysis.fatigue_curve.length >= 3) {
    const activeCurve = (analysis.fatigue_curve as number[]).filter((v: number) => v >= 5);
    if (activeCurve.length >= 2) {
      const avg = activeCurve.reduce((a: number, v: number) => a + v, 0) / activeCurve.length;
      if (avg > 0) {
        const variance = activeCurve.reduce((a: number, v: number) => a + Math.pow(v - avg, 2), 0) / activeCurve.length;
        const cv = Math.sqrt(variance) / avg;
        consistency = Math.max(0, Math.min(99, Math.round(99 * (1 - cv * 1.5))));
      }
    }
  } else if (analysis.fatigue_drop_pct != null) {
    consistency = Math.max(0, Math.min(99, Math.round(99 - analysis.fatigue_drop_pct * 1.5)));
  }

  // Part 3: Total work (25%) — punch count scored against active working time
  // Use fatigue_curve length for duration when available (avoids circular PPM dependency)
  const activeDurationMin = analysis.fatigue_curve?.length >= 2
    ? (analysis.fatigue_curve.length * 15) / 60
    : (analysis.punches_per_minute || 0) > 0
      ? (analysis.punch_count || 0) / analysis.punches_per_minute
      : 2;
  const expectedPunchesAtMid = activeDurationMin * b.ppm.mid;
  const expectedPunchesAtCeiling = activeDurationMin * b.ppm.ceiling;
  const expectedPunchesAtFloor = activeDurationMin * b.ppm.floor;
  const totalWork = scoreBenchmark(
    analysis.punch_count || 0,
    { floor: expectedPunchesAtFloor, mid: expectedPunchesAtMid, ceiling: expectedPunchesAtCeiling },
  );

  return Math.round(ppmScore * 0.40 + consistency * 0.30 + totalWork * 0.30);
}

function scoreComboDepth(analysis: any, roundType: string, durationMin: number): number {
  const b = BENCHMARKS[roundType] || BENCHMARKS['bag'];
  const combosPerMin = durationMin > 0 ? (analysis.combo_count || 0) / durationMin : 0;
  const rateScore = scoreBenchmark(combosPerMin, b.combos_per_min);
  const lengthScore = scoreBenchmark(analysis.avg_combo_length || 1, b.avg_combo_length);
  return Math.round(rateScore * 0.4 + lengthScore * 0.6);
}

function scoreHeadMovement(analysis: any, roundType: string, defenseDrillRating: number): number {
  if (roundType === 'sparring') {
    const b = BENCHMARKS[roundType];
    if (b.defense_slips && b.defense_guard_drops) {
      const slipScore = scoreBenchmark(analysis.defense_slips || 0, b.defense_slips);
      const guardScore = scoreInverted(analysis.defense_guard_drops || 0, b.defense_guard_drops);
      return Math.round(slipScore * 0.5 + guardScore * 0.5);
    }
  }

  if (roundType === 'padwork') {
    // Padwork: use actual video data — defensive_responsibility is the primary signal,
    // with slips as bonus and guard drops as penalty (pad holders often throw punches).
    const defResp = analysis.defensive_responsibility ?? 50;
    const slips = analysis.defense_slips;
    const guardDrops = analysis.defense_guard_drops;
    const b = BENCHMARKS.padwork;

    // If we have slip/guard data from video, blend it with defensive responsibility
    if (slips != null && guardDrops != null && b.defense_slips && b.defense_guard_drops) {
      const slipScore = scoreBenchmark(slips, b.defense_slips);
      const guardScore = scoreInverted(guardDrops, b.defense_guard_drops);
      // 50% defensive responsibility + 25% slips + 25% guard discipline
      return Math.round(defResp * 0.50 + slipScore * 0.25 + guardScore * 0.25);
    }

    // Fallback: just defensive responsibility
    return defResp;
  }

  // Bag: use defense drill rating (genuinely can't evaluate)
  return defenseDrillRating;
}

function scoreFootwork(analysis: any): number {
  return analysis.footwork_score ?? 0;
}

function scoreEndurance(analysis: any, roundType: string): number {
  const b = BENCHMARKS[roundType] || BENCHMARKS['bag'];
  const ppmCeiling = b.ppm.ceiling;

  // Part 1: Sustained Intensity (40%)
  const sustainedIntensity = ppmCeiling > 0
    ? Math.min(100, ((analysis.punches_per_minute || 0) / ppmCeiling) * 100)
    : 50;

  // Part 2: Fatigue Resistance (35%)
  let fatigueResistance = 50;
  if (analysis.fatigue_curve && analysis.fatigue_curve.length >= 3) {
    const curve = analysis.fatigue_curve as number[];
    const thirdLen = Math.max(1, Math.floor(curve.length / 3));
    const firstThird = curve.slice(0, thirdLen);
    const lastThird = curve.slice(curve.length - thirdLen);
    const firstThirdAvg = firstThird.reduce((a: number, v: number) => a + v, 0) / firstThird.length;
    const lastThirdAvg = lastThird.reduce((a: number, v: number) => a + v, 0) / lastThird.length;
    if (firstThirdAvg > 0) {
      const dropPct = Math.max(0, (firstThirdAvg - lastThirdAvg) / firstThirdAvg * 100);
      // 1.5x: scores reach 0 at ~67% drop instead of 50%, so beginners improving
      // from 70%→50% drop see visible progress rather than both being stuck at 0.
      fatigueResistance = Math.max(0, 100 - dropPct * 1.5);
    } else {
      fatigueResistance = 0;
    }
  }

  // Part 3: Late-Round Output (25%)
  let lateRoundOutput = 50;
  if (analysis.fatigue_curve && analysis.fatigue_curve.length >= 2) {
    const curve = analysis.fatigue_curve as number[];
    const lastTwo = curve.slice(-2);
    const lateAvg = lastTwo.reduce((a: number, v: number) => a + v, 0) / lastTwo.length;
    lateRoundOutput = ppmCeiling > 0 ? Math.min(100, (lateAvg / ppmCeiling) * 100) : 50;
  }

  // Sparring: favor fatigue resistance over raw PPM volume (tactical fighters throw less)
  if (roundType === 'sparring') {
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

function scoreWorkRate(analysis: any, roundType: string): number {
  const activityThreshold = roundType === 'sparring' ? 3 : 5;

  if (analysis.fatigue_curve && analysis.fatigue_curve.length >= 3) {
    const curve = analysis.fatigue_curve as number[];
    const activeCurve = curve.filter((v: number) => v >= activityThreshold);

    // Part 1: Output Consistency (55%) — CV of active intervals
    let consistency = 50;
    if (activeCurve.length >= 2) {
      const avg = activeCurve.reduce((a: number, v: number) => a + v, 0) / activeCurve.length;
      if (avg > 0) {
        const variance = activeCurve.reduce((a: number, v: number) => a + Math.pow(v - avg, 2), 0) / activeCurve.length;
        const cv = Math.sqrt(variance) / avg;
        consistency = Math.max(0, Math.min(99, Math.round(99 * (1 - cv / 0.6))));
      }
    }

    // Part 2: Active Interval Rate (45%) — % of intervals above threshold
    const activeRate = curve.length > 0
      ? Math.max(0, Math.min(99, Math.round((activeCurve.length / curve.length) * 99)))
      : 50;

    return Math.round(consistency * 0.55 + activeRate * 0.45);
  }

  if (analysis.fatigue_drop_pct != null) {
    return Math.max(0, Math.min(99, Math.round(100 - analysis.fatigue_drop_pct)));
  }
  return 50;
}

// --- Main breakdown calculator (3-group system) ---

function calculateBreakdown(analysis: any, roundType: string, defenseDrillRating: number = 50) {
  const cred = SUB_METRIC_CREDIBILITY[roundType] || SUB_METRIC_CREDIBILITY['bag'];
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
    console.log(`[SCORING DEBUG] Raw Gemini scores for ${roundType}:`);
    console.log(`  shot_selection: ${analysis.shot_selection_score}, combo_quality: ${analysis.combination_quality_score}`);
    console.log(`  defensive_awareness: ${analysis.defensive_awareness_score}, footwork: ${analysis.footwork_score}`);
    console.log(`  sustained_intensity: ${analysis.sustained_intensity_score}, activity_level: ${analysis.activity_level_score}`);

    accuracy = Math.round(compressScore(clamp99(analysis.shot_selection_score), roundType, 'offense'));
    comboDepth = Math.round(compressScore(clamp99(analysis.combination_quality_score ?? 50), roundType, 'offense'));
    headMovement = Math.round(compressScore(clamp99(analysis.defensive_awareness_score ?? 50), roundType, 'defense') * cred.headMovement);
    footwork = Math.round(compressScore(clamp99(analysis.footwork_score ?? 0), roundType, 'defense') * cred.footwork);
    endurance = Math.round(compressScore(clamp99(analysis.sustained_intensity_score ?? 50), roundType, 'conditioning'));
    workRate = Math.round(compressScore(clamp99(analysis.activity_level_score ?? 50), roundType, 'conditioning'));

    console.log(`[SCORING DEBUG] After compression + credibility:`);
    console.log(`  accuracy(offense): ${accuracy}, comboDepth(offense): ${comboDepth}`);
    console.log(`  headMovement(defense): ${headMovement}, footwork(defense): ${footwork}`);
    console.log(`  endurance(conditioning): ${endurance}, workRate(conditioning): ${workRate}`);
  } else {
    // --- Fallback: old counting-based scoring for existing analysis data ---
    const durationMin = analysis.fatigue_curve?.length > 0
      ? (analysis.fatigue_curve.length * 15) / 60
      : analysis.punches_per_minute > 0
        ? analysis.punch_count / analysis.punches_per_minute
        : 2;

    accuracy = roundType === 'bag'
      ? Math.round(compressOutputScore(scoreOutput(analysis)))
      : roundType === 'sparring'
        ? Math.round(compressScore(scoreAggression(analysis), roundType))
        : Math.round(compressScore(scoreAccuracy(analysis, roundType), roundType));
    comboDepth = Math.round(compressScore(scoreComboDepth(analysis, roundType, durationMin), roundType));
    headMovement = Math.round(compressScore(scoreHeadMovement(analysis, roundType, defenseDrillRating), roundType) * cred.headMovement);
    footwork = Math.round(compressScore(scoreFootwork(analysis), roundType) * cred.footwork);
    endurance = Math.round(compressScore(scoreEndurance(analysis, roundType), roundType));
    workRate = Math.round(compressScore(scoreWorkRate(analysis, roundType), roundType));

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
  const offWeights = roundType === 'bag' ? BAG_OFFENSE_WEIGHTS : SUB_METRIC_WEIGHTS.offense;
  let offenseBase = Math.round(
    accuracy * offWeights.accuracy +
    comboDepth * offWeights.comboDepth
  );

  // For old counting data: timing_score blends into offense for bag/padwork
  // For qualitative data: timing is already captured in shot_selection_score
  if (!hasQualitative && roundType !== 'sparring' && analysis.timing_score != null) {
    offenseBase = Math.round(offenseBase * 0.85 + analysis.timing_score * 0.15);
  }

  // Defense blending
  if (roundType === 'sparring') {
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

  const detail = { accuracy, comboDepth, headMovement, footwork, endurance, workRate };

  // Group scores
  const offense = offenseBase;
  const defense = Math.round(
    headMovement * SUB_METRIC_WEIGHTS.defense.headMovement +
    footwork * SUB_METRIC_WEIGHTS.defense.footwork
  );
  const conditioning = Math.round(
    endurance * SUB_METRIC_WEIGHTS.conditioning.endurance +
    workRate * SUB_METRIC_WEIGHTS.conditioning.workRate
  );

  const groups = { offense, defense, conditioning };

  // Round-winner bounds checking for sparring
  if (roundType === 'sparring' && analysis.round_winner === 'selected') {
    groups.offense = Math.max(groups.offense, 30);
    groups.defense = Math.max(groups.defense, 25);
  }
  if (roundType === 'sparring' && analysis.round_winner === 'opponent' && analysis.round_score === '10-8') {
    groups.offense = Math.min(groups.offense, 55);
  }

  // Rating = per-round-type weighted sum × type-specific scale
  // Scale ensures padwork maxes ~750, bag ~700, sparring ~990.
  const w = ROUND_TYPE_GROUP_WEIGHTS[roundType] || GROUP_WEIGHTS;
  const scale = ROUND_TYPE_RATING_SCALE[roundType] || 10;
  const rating = Math.min(Math.max(Math.round(
    (groups.offense * w.offense +
     groups.defense * w.defense +
     groups.conditioning * w.conditioning) * scale
  ), 0), 1000);

  return { groups, detail, rating };
}

// =============================================================================
// OUTLIER DETECTION — consistency scoring for retry logic
// =============================================================================

function getConsistencyScore(analysis: any, roundType: string): number {
  let flags = 0;

  // Check 1: PPM floor (activity must exist)
  const ppmFloor = roundType === 'sparring' ? 5 : roundType === 'padwork' ? 10 : 12;
  if ((analysis.punches_per_minute || 0) < ppmFloor &&
      analysis.fatigue_curve?.length >= 3) flags++;

  // Check 2: Score metric spread (no metric should be 40+ points from median)
  const scores = [
    analysis.footwork_score, analysis.timing_score,
    analysis.defensive_responsibility, analysis.pressure_score,
    analysis.ring_generalship_score
  ].filter((s: any) => s != null) as number[];
  if (scores.length >= 3) {
    const sorted = [...scores].sort((a: number, b: number) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    if (scores.some((s: number) => Math.abs(s - median) > 40)) flags++;
  }

  // Check 3: Active fighter but all technique scores < 20
  if ((analysis.punch_count || 0) > 30 && scores.every((s: number) => s < 20)) flags++;

  // Check 4: Round winner contradiction
  if (roundType === 'sparring') {
    if (analysis.round_winner === 'selected' && (analysis.pressure_score ?? 50) < 20) flags++;
    if (analysis.round_winner === 'opponent' && analysis.round_score === '10-8' &&
        (analysis.pressure_score ?? 50) > 70) flags++;
  }

  // Check 5: Fatigue curve vs punch count (>2x discrepancy)
  if (analysis.fatigue_curve?.length >= 2 && analysis.punch_count > 0) {
    const implied = analysis.fatigue_curve.reduce((s: number, p: number) => s + p * 0.25, 0);
    if (implied > 0 && (analysis.punch_count / implied > 2 || implied / analysis.punch_count > 2)) flags++;
  }

  return flags;
}

// Parse Gemini JSON response — handle LLM quirks
function parseGeminiResponse(responseText: string): any {
  let cleanJson = responseText.trim();
  // Strip markdown code blocks
  if (cleanJson.startsWith('```')) {
    cleanJson = cleanJson.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }
  // Remove trailing commas before } or ]
  cleanJson = cleanJson.replace(/,\s*([}\]])/g, '$1');
  // Remove single-line comments
  cleanJson = cleanJson.replace(/\/\/.*$/gm, '');
  // Remove any non-JSON prefix/suffix text
  const jsonStart = cleanJson.indexOf('{');
  const jsonEnd = cleanJson.lastIndexOf('}');
  if (jsonStart !== -1 && jsonEnd !== -1) {
    cleanJson = cleanJson.substring(jsonStart, jsonEnd + 1);
  }

  try {
    return JSON.parse(cleanJson);
  } catch (parseErr: any) {
    // Attempt to repair truncated JSON from Gemini
    let repaired = cleanJson;
    repaired = repaired.replace(/,\s*"[^"]*"?\s*:?\s*"?[^"{}[\]]*$/, '');
    const openBraces = (repaired.match(/{/g) || []).length;
    const closeBraces = (repaired.match(/}/g) || []).length;
    const openBrackets = (repaired.match(/\[/g) || []).length;
    const closeBrackets = (repaired.match(/\]/g) || []).length;
    repaired += ']'.repeat(Math.max(0, openBrackets - closeBrackets));
    repaired += '}'.repeat(Math.max(0, openBraces - closeBraces));
    try {
      const result = JSON.parse(repaired);
      console.warn('Repaired truncated Gemini JSON response');
      return result;
    } catch {
      throw new Error(`JSON parse error: ${parseErr.message} | Raw: ${responseText.substring(0, 500)}`);
    }
  }
}

// Validate and sanitize Gemini analysis output
function validateAnalysis(analysis: any, roundType: string): number | null {
  // Normalize fatigue_curve — Gemini sometimes returns objects instead of flat numbers
  if (Array.isArray(analysis.fatigue_curve) && analysis.fatigue_curve.length > 0) {
    if (typeof analysis.fatigue_curve[0] === 'object') {
      analysis.fatigue_curve = analysis.fatigue_curve.map((item: any) =>
        typeof item === 'number' ? item : (item.ppm ?? item.value ?? item.PPM ?? 0)
      );
    }
  }

  // 1. Ensure fatigue_curve is a valid array of positive numbers
  if (!Array.isArray(analysis.fatigue_curve)) {
    analysis.fatigue_curve = [];
  }
  analysis.fatigue_curve = analysis.fatigue_curve
    .map((v: any) => typeof v === 'number' && v >= 0 ? v : 0)
    .filter((v: number) => v > 0 || analysis.fatigue_curve.length <= 1);

  // 2. Derive duration from curve (each interval = 15 seconds)
  const derivedDurationSec = analysis.fatigue_curve.length > 0
    ? analysis.fatigue_curve.length * 15
    : null;

  // 3. Validate punch_count is a positive integer
  analysis.punch_count = Math.max(0, Math.round(analysis.punch_count || 0));

  // 4. Validate & reconcile punch_breakdown with punch_count
  if (analysis.punch_breakdown) {
    const pb = analysis.punch_breakdown;
    pb.jabs = Math.max(0, Math.round(pb.jabs || 0));
    pb.crosses = Math.max(0, Math.round(pb.crosses || 0));
    pb.hooks = Math.max(0, Math.round(pb.hooks || 0));
    pb.uppercuts = Math.max(0, Math.round(pb.uppercuts || 0));
    pb.body_shots = Math.max(0, Math.round(pb.body_shots || 0));

    const breakdownSum = pb.jabs + pb.crosses + pb.hooks + pb.uppercuts + pb.body_shots;

    if (breakdownSum > 0 && analysis.punch_count > 0 && breakdownSum !== analysis.punch_count) {
      const scale = analysis.punch_count / breakdownSum;
      pb.jabs = Math.round(pb.jabs * scale);
      pb.crosses = Math.round(pb.crosses * scale);
      pb.hooks = Math.round(pb.hooks * scale);
      pb.uppercuts = Math.round(pb.uppercuts * scale);
      pb.body_shots = analysis.punch_count - pb.jabs - pb.crosses - pb.hooks - pb.uppercuts;
      if (pb.body_shots < 0) pb.body_shots = 0;
    } else if (breakdownSum > 0 && analysis.punch_count === 0) {
      analysis.punch_count = breakdownSum;
    }
  }

  // 5. Normalize fatigue_curve so it is mathematically consistent with punch_count.
  if (analysis.fatigue_curve.length >= 2 && analysis.punch_count > 0) {
    const curve = analysis.fatigue_curve as number[];
    const impliedTotal = curve.reduce((sum: number, ppm: number) => sum + ppm * 0.25, 0);
    if (impliedTotal > 0) {
      const scale = analysis.punch_count / impliedTotal;
      if (Math.abs(impliedTotal - analysis.punch_count) > 2) {
        analysis.fatigue_curve = curve.map((ppm: number) => Math.round(ppm * scale));
      }
    }
  }

  // 6. Recalculate PPM from punch_count and duration (most reliable)
  if (derivedDurationSec && derivedDurationSec > 0 && analysis.punch_count > 0) {
    const derivedPPM = Math.round((analysis.punch_count / derivedDurationSec) * 60 * 10) / 10;
    analysis.punches_per_minute = derivedPPM;
  } else {
    analysis.punches_per_minute = Math.max(0, analysis.punches_per_minute || 0);
  }

  // 7. Clamp all percentage fields to 0-100
  analysis.accuracy_pct = Math.min(100, Math.max(0, Math.round(analysis.accuracy_pct || 0)));
  analysis.clean_contact_rate = Math.min(100, Math.max(0, Math.round(analysis.clean_contact_rate || 0)));
  analysis.fatigue_drop_pct = Math.min(100, Math.max(0, Math.round(analysis.fatigue_drop_pct || 0)));

  // 8. Recalculate fatigue_drop_pct from actual curve data (more reliable than AI estimate)
  if (analysis.fatigue_curve.length >= 4) {
    const curve = analysis.fatigue_curve as number[];
    const halfLen = Math.floor(curve.length / 2);
    const firstHalf = curve.slice(0, halfLen);
    const secondHalf = curve.slice(halfLen);
    const firstAvg = firstHalf.reduce((a: number, b: number) => a + b, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((a: number, b: number) => a + b, 0) / secondHalf.length;
    if (firstAvg > 0) {
      analysis.fatigue_drop_pct = Math.min(100, Math.max(0,
        Math.round(((firstAvg - secondAvg) / firstAvg) * 100)
      ));
    }
  }

  // 9. Clamp all 0-100 score fields
  const scoreFields = [
    'footwork_score', 'timing_score', 'defensive_responsibility',
    'ring_generalship_score', 'pressure_score',
    'shot_selection_score', 'combination_quality_score', 'defensive_awareness_score',
    'sustained_intensity_score', 'activity_level_score',
  ];
  for (const field of scoreFields) {
    if (analysis[field] != null) {
      analysis[field] = Math.min(100, Math.max(0, Math.round(analysis[field])));
    }
  }

  // 9b. Validate energy_arc (array of 3 strings)
  if (Array.isArray(analysis.energy_arc)) {
    const valid = ['strong', 'solid', 'faded'];
    analysis.energy_arc = analysis.energy_arc.slice(0, 3).map((v: string) =>
      valid.includes(String(v).toLowerCase()) ? String(v).toLowerCase() : 'solid'
    );
    while (analysis.energy_arc.length < 3) analysis.energy_arc.push('solid');
  } else {
    analysis.energy_arc = ['solid', 'solid', 'solid'];
  }

  // 9c. Validate estimated_volume_tier
  const validTiersVolume = ['low', 'moderate', 'high', 'very_high'];
  if (!validTiersVolume.includes(analysis.estimated_volume_tier)) {
    analysis.estimated_volume_tier = 'moderate';
  }

  // 9d. Validate estimated_punch_mix (string)
  if (typeof analysis.estimated_punch_mix !== 'string') {
    analysis.estimated_punch_mix = '';
  }

  // 10. Validate jab_percentage matches actual breakdown
  if (analysis.punch_breakdown && analysis.punch_count > 0) {
    analysis.jab_percentage = Math.round((analysis.punch_breakdown.jabs / analysis.punch_count) * 100);
  }

  // 11. Validate power_shots_landed doesn't exceed non-jab punches
  if (analysis.punch_breakdown) {
    const maxPower = (analysis.punch_breakdown.crosses || 0) +
      (analysis.punch_breakdown.hooks || 0) + (analysis.punch_breakdown.uppercuts || 0);
    analysis.power_shots_landed = Math.min(
      Math.max(0, Math.round(analysis.power_shots_landed || 0)),
      maxPower
    );
  }

  // 12. Cap guard drops relative to round duration (prevent hallucinated extreme counts)
  if (analysis.defense_guard_drops != null && derivedDurationSec && derivedDurationSec > 0) {
    const guardDropCap = Math.max(1, Math.ceil(derivedDurationSec / 10));
    if (analysis.defense_guard_drops > guardDropCap) {
      analysis.defense_guard_drops = guardDropCap;
    }
  }

  // 13. Validate sparring round winner fields
  if (roundType === 'sparring') {
    const validWinners = ['selected', 'opponent', 'draw'];
    if (analysis.round_winner && !validWinners.includes(analysis.round_winner)) {
      analysis.round_winner = null;
    }
    if (analysis.round_score && !/^10-(?:10|9|8)$/.test(analysis.round_score)) {
      analysis.round_score = null;
    }
    if (!analysis.round_winner) {
      analysis.round_score = null;
      analysis.winner_reasoning = null;
    }
  } else {
    analysis.round_winner = null;
    analysis.round_score = null;
    analysis.winner_reasoning = null;
  }

  // 14. Validate new sparring countable metrics
  if (roundType === 'sparring') {
    analysis.opponent_landed_clean = Math.max(0, Math.round(analysis.opponent_landed_clean || 0));
    analysis.counters_thrown = Math.max(0, Math.round(analysis.counters_thrown || 0));
    analysis.forward_time_pct = Math.min(100, Math.max(0, Math.round(analysis.forward_time_pct || 50)));
    analysis.center_ring_pct = Math.min(100, Math.max(0, Math.round(analysis.center_ring_pct || 50)));
    const validTiers = ['DOMINANT_WIN', 'COMPETITIVE_WIN', 'COMPETITIVE_LOSS', 'CLEARLY_LOST'];
    if (!validTiers.includes(analysis.round_tier)) analysis.round_tier = null;
    if (derivedDurationSec && derivedDurationSec > 0) {
      const maxOppLanded = Math.ceil(derivedDurationSec / 3);
      analysis.opponent_landed_clean = Math.min(analysis.opponent_landed_clean, maxOppLanded);
    }
  } else {
    analysis.opponent_landed_clean = null;
    analysis.counters_thrown = null;
    analysis.forward_time_pct = null;
    analysis.center_ring_pct = null;
    analysis.round_tier = null;
  }

  // 15. Validate coaching fields — default empty arrays if omitted
  const VALID_TECHNIQUE_IDS = [
    'double-up-the-jab', 'load-your-cross-from-the-hips', 'set-up-the-hook',
    'combo-flow-stay-relaxed', 'body-head-body', 'punch-through-the-target',
    'slip-dont-lean', 'hands-up-chin-down', 'move-your-head-after-every-punch',
    'control-distance-with-the-jab', 'pivot-after-slipping', 'catch-and-counter',
    'breathe-with-every-punch', 'pace-the-first-minute', 'active-rest-between-rounds',
    'jump-rope-for-fight-cardio', 'shadow-box-to-recover', 'finish-strong-always',
  ];
  if (!Array.isArray(analysis.strengths)) analysis.strengths = [];
  if (!Array.isArray(analysis.improvements)) analysis.improvements = [];
  if (!Array.isArray(analysis.drill_recommendations)) analysis.drill_recommendations = [];
  analysis.drill_recommendations = analysis.drill_recommendations
    .filter((id: string) => VALID_TECHNIQUE_IDS.includes(id))
    .slice(0, 3);
  analysis.strengths = analysis.strengths.slice(0, 5);
  analysis.improvements = analysis.improvements.slice(0, 5);

  return derivedDurationSec;
}

// =============================================================================
// REQUEST HANDLER
// =============================================================================

Deno.serve(async (req) => {
  let roundId: string | undefined;
  let videoPath: string | undefined;
  let roundType: string | undefined;
  let trainingMode: string | undefined;
  let trainingInstructions: any = null;
  let fighterPosition: string | undefined;
  let fighterDescription: string | undefined;

  try {
    const body = await req.json();
    roundId = body.roundId;
    videoPath = body.videoPath;
    roundType = body.roundType;
    trainingMode = body.trainingMode;
    trainingInstructions = body.trainingInstructions || null;
    fighterPosition = body.fighterPosition;
    fighterDescription = body.fighterDescription;

    if (!roundId || !videoPath) {
      return new Response(JSON.stringify({ error: 'Missing roundId or videoPath' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    await supabase.from('rounds').update({ status: 'processing' }).eq('id', roundId);

    // Fetch user's last completed round analysis for calibration context
    const { data: roundInfo0 } = await supabase
      .from('rounds')
      .select('user_id')
      .eq('id', roundId)
      .single();

    let previousAnalysis: any = null;
    let previousRounds: any[] = [];
    if (roundInfo0?.user_id) {
      // Fetch last 5 same-mode completed rounds (excluding current) for trend context
      let query = supabase
        .from('rounds')
        .select('analysis, rating, type, created_at')
        .eq('user_id', roundInfo0.user_id)
        .eq('status', 'completed')
        .neq('id', roundId)
        .order('created_at', { ascending: false })
        .limit(5);
      if (roundType) {
        query = query.eq('type', roundType);
      }
      const { data: prevRounds } = await query;
      if (prevRounds && prevRounds.length > 0) {
        previousRounds = prevRounds;
        // Keep previousAnalysis pointing to most recent for backward compat
        previousAnalysis = prevRounds[0];
      }
    }

    // Download video from Supabase storage
    const { data: videoData, error: downloadError } = await supabase.storage
      .from('videos')
      .download(videoPath);

    if (downloadError || !videoData) {
      throw new Error(`Failed to download video: ${JSON.stringify(downloadError)}`);
    }

    // Determine MIME type
    const extension = videoPath.split('.').pop()?.toLowerCase();
    const mimeType = extension === 'mov' ? 'video/quicktime' : 'video/mp4';

    // Upload video to Gemini Files API (avoids base64 memory explosion)
    const fileUri = await uploadToGemini(videoData, mimeType);

    // Select type-specific prompt + optional training mode enhancement
    let prompt = TYPE_PROMPTS[roundType || 'bag'] || TYPE_PROMPTS['bag'];
    if (trainingMode && TRAINING_MODE_PROMPTS[trainingMode]) {
      prompt += TRAINING_MODE_PROMPTS[trainingMode];
    }

    // Inject actual training instructions so Gemini knows what punches were called
    if (trainingInstructions && trainingMode === 'combo' && trainingInstructions.combos) {
      const combos = trainingInstructions.combos as { notation: string; callout: string; calledAt: number }[];
      if (combos.length > 0) {
        const comboList = combos.map((c, i) =>
          `  ${i + 1}. "${c.callout}" (${c.notation}) at ${Math.round(c.calledAt)}s`
        ).join('\n');

        // Count expected punches from notations
        const expectedBreakdown = { jabs: 0, crosses: 0, hooks: 0, uppercuts: 0, body_shots: 0 };
        for (const c of combos) {
          // Parse notation: 1=jab, 2=cross, 3=hook, 4=hook(rear), 5=uppercut(lead), 6=uppercut(rear), b suffix=body
          const parts = c.notation.split('-');
          for (const p of parts) {
            const isBody = p.endsWith('b');
            const num = p.replace('b', '');
            if (isBody) {
              expectedBreakdown.body_shots++;
            } else if (num === '1') {
              expectedBreakdown.jabs++;
            } else if (num === '2') {
              expectedBreakdown.crosses++;
            } else if (num === '3' || num === '4') {
              expectedBreakdown.hooks++;
            } else if (num === '5' || num === '6') {
              expectedBreakdown.uppercuts++;
            }
          }
        }
        const expectedTotal = expectedBreakdown.jabs + expectedBreakdown.crosses +
          expectedBreakdown.hooks + expectedBreakdown.uppercuts + expectedBreakdown.body_shots;

        prompt += `

EXACT COMBOS CALLED DURING THIS SESSION (${combos.length} combos):
${comboList}

EXPECTED PUNCH BREAKDOWN (if fighter completed every combo perfectly):
- Total punches: ${expectedTotal}
- Jabs: ${expectedBreakdown.jabs}, Crosses: ${expectedBreakdown.crosses}, Hooks: ${expectedBreakdown.hooks}, Uppercuts: ${expectedBreakdown.uppercuts}, Body shots: ${expectedBreakdown.body_shots}

CRITICAL PUNCH COUNTING INSTRUCTIONS:
- The fighter was TOLD to throw these specific combos. Use this as your GUIDE for classification.
- If you see a 3-punch combo at ~${Math.round(combos[0]?.calledAt || 5)}s that looks like jab-cross-hook, it was probably "${combos[0]?.callout || 'jab cross hook'}".
- COUNT every punch the fighter actually throws, including extra punches between called combos (warm-up jabs, resets, etc.).
- The actual punch_count may be HIGHER than ${expectedTotal} if the fighter threw extra punches, or LOWER if they missed combos.
- CLASSIFY based on what you SEE, but use the called combos to resolve ambiguous punches (e.g., a straight punch right after "jab cross" was called is likely a cross, not a jab).`;
      }
    }

    if (trainingInstructions && trainingMode === 'tempo' && trainingInstructions.phases) {
      const phases = trainingInstructions.phases as { name: string; targetPPM: number; durationSec: number }[];
      if (phases.length > 0) {
        const phaseList = phases.map((p, i) =>
          `  Phase ${i + 1}: "${p.name}" — target ${p.targetPPM} PPM for ${p.durationSec}s`
        ).join('\n');

        prompt += `

EXACT TEMPO PHASES FOR THIS SESSION:
${phaseList}

PUNCH COUNTING INSTRUCTIONS FOR TEMPO:
- This is sustained bag work at progressive pace targets. The fighter should be throwing CONTINUOUS punches.
- Count EVERY single punch — jabs, crosses, hooks, uppercuts, body shots. Even light taps and range-finders count.
- For tempo rounds, fighters typically throw a lot of jabs and crosses to maintain pace, with hooks and uppercuts mixed in.
- fatigue_curve: calculate the ACTUAL PPM for each 15-second interval by counting punches in that specific interval.
- Compare the actual PPM per interval against the target PPM for that phase to assess pace accuracy.`;
      }
    }

    // Inject historical context so Gemini can calibrate scores relative to previous performance
    if (previousAnalysis?.analysis) {
      const prev = previousAnalysis.analysis;
      prompt += `

HISTORICAL CONTEXT — PREVIOUS ROUND (${previousAnalysis.type} round, rated ${previousAnalysis.rating}/1000):
The same fighter's most recent analyzed round had these scores:
- Shot Selection: ${prev.shot_selection_score ?? prev.accuracy_pct ?? 'N/A'}/100
- Combo Quality: ${prev.combination_quality_score ?? 'N/A'}/100
- Defensive Awareness: ${prev.defensive_awareness_score ?? 'N/A'}/100
- Footwork: ${prev.footwork_score ?? 'N/A'}/100
- Sustained Intensity: ${prev.sustained_intensity_score ?? 'N/A'}/100
- Activity Level: ${prev.activity_level_score ?? 'N/A'}/100
- Estimated punch count: ${prev.punch_count ?? 'N/A'}, PPM: ${prev.punches_per_minute ?? 'N/A'}

JUDGE SUMMARY COMPARISON INSTRUCTIONS:
- In the judge_summary, weave in 1-2 SPECIFIC comparisons to the previous round. Examples:
  "Shot selection has sharpened noticeably since last session — more purposeful setups and better timing on the cross."
  "Conditioning took a step back — visible fade in the last third where the previous round stayed strong."
- Make comparisons NARRATIVE — explain what the change MEANS for the fighter's development.
- If a key area improved significantly, highlight it as progress. If it regressed, frame it as an area to watch.`;

      // Add trend summary when 3+ previous rounds exist
      if (previousRounds.length >= 3) {
        const ratings = previousRounds.map((r: any) => r.rating).filter((r: any) => r != null);
        if (ratings.length >= 3) {
          const recent = ratings.slice(0, Math.min(3, ratings.length));
          const avgRecent = recent.reduce((a: number, b: number) => a + b, 0) / recent.length;
          const oldest = ratings[ratings.length - 1];
          const trend = avgRecent > oldest + 15 ? 'IMPROVING' : avgRecent < oldest - 15 ? 'DECLINING' : 'STABLE';
          prompt += `

TREND OVER LAST ${ratings.length} ROUNDS: ${trend} (recent avg: ${Math.round(avgRecent)}, oldest: ${oldest})
- When writing strengths, note if a skill has clearly improved compared to previous rounds.
- When writing improvements, note if a weakness is recurring across multiple sessions.`;
        }
      }

      prompt += `

CALIBRATION INSTRUCTIONS — READ CAREFULLY:
SCORING CONSISTENCY:
- Your PRIMARY QUALITATIVE SCORES (shot_selection_score, combination_quality_score, defensive_awareness_score, sustained_intensity_score, activity_level_score) are the most important output. Score based on what you observe in THIS video.
- Use the previous round's scores as a REFERENCE POINT for technique quality.
- If the fighter shows CLEAR improvement in technique, score HIGHER than the previous value.
- If the fighter shows CLEAR regression, score LOWER.
- If technique quality is SIMILAR, score in the SAME RANGE (within 3-5 points) — do NOT randomly score 10+ points different for equivalent technique.
- Be CONSISTENT: the same technique quality should produce the same score regardless of which video it appears in.
- SUPPLEMENTARY ESTIMATES (punch_count, fatigue_curve, etc.) are best-effort — small counting errors are acceptable. Do not copy from previous rounds.`;
    } else {
      prompt += `

IMPORTANT SCORING NOTES:
- COUNT PUNCHES PRECISELY: watch the full video and count every individual punch. Do not estimate or round.
- FATIGUE CURVE ACCURACY: calculate PPM for each 15-second interval by counting punches in that specific interval. Do not extrapolate.
- Be CONSISTENT in scoring: the same technique quality should always produce the same score.`;
    }

    // Build system instruction for fighter identification (Gemini treats this as unbreakable constraint)
    let systemInstruction: string | null = null;
    if (roundType === 'sparring' && fighterPosition) {
      const side = fighterPosition.toUpperCase();
      const hasDescription = fighterDescription && fighterDescription.trim().length > 0;
      const descPart = hasDescription
        ? `\nPRIMARY IDENTIFIER — APPEARANCE: The fighter to analyze is wearing ${fighterDescription}. Use this as your main way to track them throughout the video. Fighters move around during sparring and will switch sides, so clothing/appearance is the most reliable identifier.`
        : '';
      const positionNote = hasDescription
        ? `\nSECONDARY IDENTIFIER — STARTING POSITION: At the start of the video, this fighter is on the ${side} side. Use this only to initially locate them, then track by appearance.`
        : `\nPOSITION: The fighter starts on the ${side} side of the frame. Track this individual throughout the round even as they move and switch sides.`;
      systemInstruction = `MANDATORY CONSTRAINT — FIGHTER IDENTIFICATION:
You MUST analyze ONLY one specific fighter in this video.${descPart}${positionNote}

TRACKING RULES:
- Fighters move around and switch sides during sparring — do NOT assume the analyzed fighter stays on one side
- Track the analyzed fighter by their appearance (clothing, gloves, build) throughout the entire video
- If fighters cross over or switch positions, follow the analyzed fighter based on what they are wearing
- The video may contain CUTS or EDITS (trimmed clips, spliced footage) — after any jump cut or camera change, re-identify the analyzed fighter by appearance before continuing analysis
- Do NOT assume the fighter is on the same side after a cut — always re-locate them by what they are wearing

SCORING RULES — apply ALL metrics to the analyzed fighter ONLY:
1. punch_count, punches_per_minute, punch_breakdown = ONLY punches thrown by the analyzed fighter
2. accuracy_pct, clean_contact_rate = ONLY the analyzed fighter's punches that landed
3. defense_slips = ONLY defensive movements made by the analyzed fighter
4. defense_guard_drops = ONLY times the analyzed fighter's guard dropped
5. footwork_score, timing_score, ring_generalship_score, pressure_score = evaluate ONLY the analyzed fighter
6. judge_summary = assess ONLY the analyzed fighter's performance
7. When the OTHER fighter throws punches, those are INCOMING attacks — they do NOT count toward punch_count
8. When the OTHER fighter lands punches on the analyzed fighter, that reflects poorly on defense_slips (failure to slip) and defense_guard_drops (if guard was down)

The other fighter does NOT exist for scoring purposes. Every single metric is about the analyzed fighter exclusively.`;

      const reminderDesc = hasDescription ? `the fighter wearing ${fighterDescription}` : `the ${side}-side fighter`;
      prompt = `[REMINDER: Analyze ONLY ${reminderDesc}. Track them by appearance throughout the video. All metrics are exclusively about them.]\n\n` + prompt;
    }

    // Call Gemini with file reference + system instruction
    const makeRequestBody = (promptText: string) => {
      const body: any = {
        contents: [
          {
            parts: [
              { file_data: { file_uri: fileUri, mime_type: mimeType } },
              { text: promptText },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.0,
          topK: 1,
          maxOutputTokens: 12288,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingBudget: 4096,
          },
        },
      };
      if (systemInstruction) {
        body.system_instruction = {
          parts: [{ text: systemInstruction }],
        };
      }
      return body;
    };

    const callGemini = async (requestBody: any) => {
      const geminiResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        }
      );

      if (!geminiResponse.ok) {
        const errorText = await geminiResponse.text();
        throw new Error(`Gemini API error: ${geminiResponse.status} - ${errorText}`);
      }

      const geminiResult = await geminiResponse.json();
      const responseText = geminiResult.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!responseText) {
        throw new Error('No response from Gemini');
      }

      return parseGeminiResponse(responseText);
    };

    // First Gemini call
    const rt = roundType || 'bag';
    let analysis = await callGemini(makeRequestBody(prompt));
    let derivedDurationSec = validateAnalysis(analysis, rt);

    // Short video dual-call: for videos ≤ 60s, always do a verification call and average
    // because Gemini vision is much less stable on short clips.
    const isShortVideo = derivedDurationSec != null && derivedDurationSec <= 60;
    if (isShortVideo) {
      console.log(`Short video detected (${derivedDurationSec}s), running verification call...`);
      const verifyPrompt = prompt + `\n\nIMPORTANT — SHORT CLIP: This video is very short (under 60 seconds). Count EVERY single punch carefully. Watch the full clip at least twice mentally before committing to your count. For the fatigue_curve, each interval is 15 seconds — for a 30-second clip that means exactly 2 intervals. Make sure your punch_count matches exactly what you see.`;
      try {
        const analysis2 = await callGemini(makeRequestBody(verifyPrompt));
        validateAnalysis(analysis2, rt);

        // Average the two calls' numeric metrics for stability
        const avg = (a: number, b: number) => Math.round((a + b) / 2);
        const avgF = (a: number, b: number) => Math.round(((a + b) / 2) * 10) / 10;

        // Use the call with more punches counted (undercounting is more common than overcounting)
        const primary = analysis.punch_count >= analysis2.punch_count ? analysis : analysis2;
        const secondary = primary === analysis ? analysis2 : analysis;

        // Average key metrics, but prefer the higher punch count's associated values
        analysis.punch_count = primary.punch_count;
        analysis.accuracy_pct = avg(primary.accuracy_pct, secondary.accuracy_pct);
        analysis.clean_contact_rate = avg(primary.clean_contact_rate, secondary.clean_contact_rate);
        analysis.combo_count = avg(primary.combo_count, secondary.combo_count);
        analysis.avg_combo_length = avgF(primary.avg_combo_length, secondary.avg_combo_length);
        // Use primary's fatigue_curve since it aligns with primary's punch_count
        analysis.fatigue_curve = primary.fatigue_curve;
        analysis.fatigue_drop_pct = primary.fatigue_drop_pct;
        // Average the score metrics (both qualitative and legacy)
        const scoreAvgFields = [
          'footwork_score', 'timing_score', 'defensive_responsibility',
          'shot_selection_score', 'combination_quality_score', 'defensive_awareness_score',
          'sustained_intensity_score', 'activity_level_score',
        ];
        for (const field of scoreAvgFields) {
          if (analysis[field] != null && analysis2[field] != null) {
            analysis[field] = avg(analysis[field], analysis2[field]);
          }
        }
        // Use primary's breakdown since it matches primary's punch_count
        analysis.punch_breakdown = primary.punch_breakdown;
        // Use primary's coaching fields (more punches = more to talk about)
        analysis.judge_summary = primary.judge_summary;
        analysis.strengths = primary.strengths;
        analysis.improvements = primary.improvements;
        analysis.drill_recommendations = primary.drill_recommendations;

        // Re-validate after averaging
        derivedDurationSec = validateAnalysis(analysis, rt);
        console.log(`Short video averaged: ${primary.punch_count} punches (primary), accuracy ${analysis.accuracy_pct}%`);
      } catch (verifyErr: any) {
        console.warn(`Short video verification call failed, keeping original: ${verifyErr.message}`);
      }
    }

    // Outlier detection + retry (for longer videos or if short-video averaging still has issues)
    const flags1 = getConsistencyScore(analysis, rt);
    if (flags1 >= 2) {
      console.log(`Consistency check failed (${flags1} flags), retrying with anchor context...`);
      const retryPrompt = prompt + `\n\nVERIFICATION CONTEXT: A previous analysis of this same video found ${analysis.punch_count} punches at ${analysis.punches_per_minute} PPM. Re-analyze carefully and verify your counts independently.`;
      try {
        const analysis2 = await callGemini(makeRequestBody(retryPrompt));
        const derivedDurationSec2 = validateAnalysis(analysis2, rt);
        const flags2 = getConsistencyScore(analysis2, rt);
        if (flags2 < flags1) {
          console.log(`Retry improved consistency: ${flags1} → ${flags2} flags`);
          analysis = analysis2;
          derivedDurationSec = derivedDurationSec2;
        } else {
          console.log(`Retry did not improve (${flags2} flags), keeping original`);
        }
      } catch (retryErr: any) {
        console.warn(`Retry failed, keeping original: ${retryErr.message}`);
      }
    }

    // Fetch defense_drill_rating from profile BEFORE scoring (for scoreHeadMovement on bag/pad)
    // Reuse roundInfo0 (already fetched above for historical context)
    const roundInfo = roundInfo0;
    let defenseDrillRating = 50;
    if (roundInfo) {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('defense_drill_rating')
        .eq('user_id', roundInfo.user_id)
        .single();
      defenseDrillRating = profileData?.defense_drill_rating ?? 50;
    }

    // Calculate rating using 3-group scoring
    const ratingBreakdown = calculateBreakdown(analysis, rt, defenseDrillRating);
    let rating = ratingBreakdown.rating;

    // Score anchoring: if previous rounds exist, clamp the new per-round rating
    // within a ±15% band of the historical median to prevent wild Gemini variance.
    if (previousRounds.length >= 2) {
      const prevRatings = previousRounds
        .map((r: any) => r.rating)
        .filter((r: any) => r != null && r > 0)
        .sort((a: number, b: number) => a - b);

      if (prevRatings.length >= 2) {
        const median = prevRatings[Math.floor(prevRatings.length / 2)];
        const MAX_DEVIATION = 0.15; // 15% band
        const floor = Math.round(median * (1 - MAX_DEVIATION));
        const ceiling = Math.round(median * (1 + MAX_DEVIATION));
        const unclamped = rating;
        rating = Math.max(floor, Math.min(ceiling, rating));
        ratingBreakdown.rating = rating;
        if (rating !== unclamped) {
          console.log(`Score anchored: ${unclamped} → ${rating} (median: ${median}, band: ${floor}-${ceiling})`);
        }
      }
    }

    const durationSeconds = derivedDurationSec;

    // Update round with results — store new { groups, detail } format
    const { error: updateError } = await supabase
      .from('rounds')
      .update({
        status: 'completed',
        analysis,
        rating,
        rating_breakdown: ratingBreakdown,
        duration_seconds: durationSeconds,
      })
      .eq('id', roundId);

    if (updateError) {
      throw new Error(`Failed to update round: ${updateError.message}`);
    }

    // Update profile career rating
    if (roundInfo) {
      await updateCareerRating(supabase, roundInfo.user_id);
    }

    return new Response(JSON.stringify({ success: true, rating, analysis }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Analysis error:', error);

    if (roundId) {
      try {
        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
        await supabase.from('rounds').update({ status: 'failed' }).eq('id', roundId);
      } catch (updateErr) {
        console.error('Failed to mark round as failed:', updateErr);
      }
    }

    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});

// =============================================================================
// BACKWARD COMPAT — detect old vs new breakdown format
// =============================================================================

function isNewBreakdown(b: any): boolean {
  return b != null && typeof b === 'object' && 'groups' in b;
}

function migrateOldBreakdown(old: any) {
  // Handle old field name aliases (volume, conditioning, comboFlow) from legacy data
  const acc = old.accuracy ?? 50;
  const def = old.defense ?? 50;
  const vol = old.volumeControl ?? old.volume ?? 50;
  const cond = old.conditioningStability ?? old.conditioning ?? 50;
  const combo = old.comboDepth ?? old.comboFlow ?? 50;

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
  };
}

function normalizeBreakdown(b: any) {
  if (b == null) return null;
  if (isNewBreakdown(b)) return b;
  return migrateOldBreakdown(b);
}

// =============================================================================
// CAREER RATING UPDATE — mirrors lib/rating.ts calculateCareerRating
// =============================================================================

async function updateCareerRating(supabase: any, userId: string) {
  // Fetch rounds — expanded to 30 for 30-day consistency window
  const { data: rounds } = await supabase
    .from('rounds')
    .select('rating, rating_breakdown, type, created_at, duration_seconds, training_session_id')
    .eq('user_id', userId)
    .eq('status', 'completed')
    .order('created_at', { ascending: false })
    .limit(30);

  if (!rounds || rounds.length === 0) return;

  const decay = 0.85;
  const careerRoundLimit = 10;

  // Fetch progressive ratings from profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('defense_drill_rating, combo_offense_rating, tempo_endurance_rating, cardio_conditioning_rating')
    .eq('user_id', userId)
    .single();

  const defenseDrillRating = profile?.defense_drill_rating ?? 50;
  const comboOffenseRating = profile?.combo_offense_rating ?? 50;
  const tempoEnduranceRating = profile?.tempo_endurance_rating ?? 50;
  const cardioConditioningRating = profile?.cardio_conditioning_rating ?? 50;

  // --- Training Consistency: rounds in last 30 days ---
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recentCount = rounds.filter((r: any) =>
    new Date(r.created_at).getTime() >= thirtyDaysAgo
  ).length;
  const trainingConsistency = Math.min(100, Math.round((recentCount / 20) * 100));

  // --- Cross-Round Stamina ---
  const recentRounds = rounds.filter((r: any) =>
    new Date(r.created_at).getTime() >= thirtyDaysAgo
  );
  const totalSeconds = recentRounds.reduce((sum: number, r: any) => sum + (r.duration_seconds || 120), 0);
  const totalMinutes = totalSeconds / 60;
  const durationScore = Math.min(100, Math.round((totalMinutes / 120) * 100));
  const sessionIds = new Set(
    recentRounds.filter((r: any) => r.training_session_id).map((r: any) => r.training_session_id)
  );
  const multiRoundBonus = Math.min(20, sessionIds.size * 5);
  const crossRoundStamina = Math.min(100, durationScore + multiRoundBonus);

  // --- Weighted average of per-round sub-metrics (last 10) ---
  // Defense sub-metrics use type-aware weighting: sparring rounds have full
  // influence on defense, bag/pad rounds have minimal influence so uploading
  // non-sparring rounds doesn't penalize the fighter score.
  const NON_SPARRING_DAMPENING = 0.75;
  // Defense: ONLY sparring influences career defense score.
  // Bag/pad can't evaluate defense properly — per-round defense is shown for feedback
  // but does not feed into career defense calculation.
  const DEFENSE_CAREER_WEIGHT: Record<string, number> = {
    sparring: 1.0,
    bag: 0,
    padwork: 0,
  };

  const topRounds = rounds.slice(0, careerRoundLimit);
  let offenseWeightSum = 0;
  let defenseWeightSum = 0;
  let conditioningWeightSum = 0;
  const detailSums = { accuracy: 0, comboDepth: 0, headMovement: 0, footwork: 0, endurance: 0, workRate: 0 };

  topRounds.forEach((round: any, i: number) => {
    const baseWeight = Math.pow(decay, i);
    const defenseMultiplier = DEFENSE_CAREER_WEIGHT[round.type] ?? 0.15;
    const defenseWeight = baseWeight * defenseMultiplier;

    if (round.rating_breakdown) {
      const normalized = normalizeBreakdown(round.rating_breakdown);
      if (normalized) {
        // Per-round detail scores are stored at face value (no credibility discount on
        // offense/conditioning), so they can be used directly. Bag/pad rounds get dampened
        // base weight (NON_SPARRING_DAMPENING) so they don't overpower sparring averages.
        const isSparring = round.type === 'sparring';
        const offCondWeight = isSparring ? baseWeight : baseWeight * NON_SPARRING_DAMPENING;

        offenseWeightSum += offCondWeight;
        conditioningWeightSum += offCondWeight;
        detailSums.accuracy += (normalized.detail.accuracy || 50) * offCondWeight;
        detailSums.comboDepth += (normalized.detail.comboDepth || 50) * offCondWeight;
        detailSums.endurance += (normalized.detail.endurance || 50) * offCondWeight;
        detailSums.workRate += (normalized.detail.workRate ?? normalized.detail.endurance ?? 50) * offCondWeight;

        // Defense: sparring has full weight, pad/bag have minimal weight.
        defenseWeightSum += defenseWeight;
        detailSums.headMovement += (normalized.detail.headMovement || 50) * defenseWeight;
        detailSums.footwork += (normalized.detail.footwork || 50) * defenseWeight;
      }
    }
  });

  const detail = {
    accuracy: offenseWeightSum > 0 ? Math.round(detailSums.accuracy / offenseWeightSum) : 50,
    comboDepth: offenseWeightSum > 0 ? Math.round(detailSums.comboDepth / offenseWeightSum) : 50,
    headMovement: defenseWeightSum > 0 ? Math.round(detailSums.headMovement / defenseWeightSum) : defenseDrillRating,
    footwork: defenseWeightSum > 0 ? Math.round(detailSums.footwork / defenseWeightSum) : 50,
    endurance: conditioningWeightSum > 0 ? Math.round(detailSums.endurance / conditioningWeightSum) : tempoEnduranceRating,
    workRate: conditioningWeightSum > 0 ? Math.round(detailSums.workRate / conditioningWeightSum) : tempoEnduranceRating,
  };

  // Group scores — 70% video analysis / 30% training for all groups.
  // Credibility scaling: blend reaches full 70/30 only when enough evidence exists.
  // For defense, pad/bag rounds contribute very little weight (0.10/0.05), so
  // defenseWeightSum stays low and defense relies mostly on drill training rating.
  // Only sparring rounds build real defense credibility.
  const videoOffense = Math.round(detail.accuracy * 0.55 + detail.comboDepth * 0.45);
  const offCredibility = Math.min(1, offenseWeightSum);
  let offense = Math.round(
    videoOffense * (0.70 * offCredibility) + comboOffenseRating * (1 - 0.70 * offCredibility)
  );

  const videoDefense = Math.round(detail.headMovement * 0.55 + detail.footwork * 0.45);
  const defCredibility = Math.min(1, defenseWeightSum);
  let defense = Math.round(
    videoDefense * (0.70 * defCredibility) + defenseDrillRating * (1 - 0.70 * defCredibility)
  );

  const videoConditioning = Math.round(detail.endurance * 0.55 + detail.workRate * 0.45);
  const trainingConditioning = Math.round(
    tempoEnduranceRating * 0.27 +
    cardioConditioningRating * 0.33 +
    trainingConsistency * 0.20 +
    crossRoundStamina * 0.20
  );
  const condCredibility = Math.min(1, conditioningWeightSum);
  let conditioning = Math.round(
    videoConditioning * (0.70 * condCredibility) + trainingConditioning * (1 - 0.70 * condCredibility)
  );

  // Training momentum: when consistent training outpaces video scores,
  // apply a modest upward adjustment so users see visible progress from training
  // even when video analysis hasn't caught up.
  const MOMENTUM_FACTOR = 0.15;
  const MOMENTUM_CAP = 8;
  const MIN_SESSIONS_FOR_MOMENTUM = 4;

  if (recentCount >= MIN_SESSIONS_FOR_MOMENTUM) {
    const sessionScale = Math.min(1, recentCount / 20);

    const offGap = Math.max(0, comboOffenseRating - videoOffense);
    offense = Math.min(99, offense + Math.min(MOMENTUM_CAP, Math.round(offGap * MOMENTUM_FACTOR * sessionScale)));

    const defGap = Math.max(0, defenseDrillRating - videoDefense);
    defense = Math.min(99, defense + Math.min(MOMENTUM_CAP, Math.round(defGap * MOMENTUM_FACTOR * sessionScale)));

    const condGap = Math.max(0, trainingConditioning - videoConditioning);
    conditioning = Math.min(99, conditioning + Math.min(MOMENTUM_CAP, Math.round(condGap * MOMENTUM_FACTOR * sessionScale)));
  }

  const groups = { offense, defense, conditioning };

  const rawCareerRating = Math.round(
    (groups.offense * GROUP_WEIGHTS.offense +
     groups.defense * GROUP_WEIGHTS.defense +
     groups.conditioning * GROUP_WEIGHTS.conditioning) * 10
  );

  // Career rating cap by evidence type:
  // Bag-only: max ~700 (can't evaluate accuracy/defense/timing against an opponent)
  // Padwork: max ~750 (pad holder adds timing/accuracy challenge but no real defense test)
  // Sparring: uncapped (full fight simulation)
  const sparringCount = rounds.filter((r: any) => r.type === 'sparring').length;
  const hasPadwork = rounds.some((r: any) => r.type === 'padwork');
  let maxCareerRating: number;
  if (sparringCount >= 5) {
    maxCareerRating = 1000;
  } else if (sparringCount > 0) {
    // 1-4 sparring rounds: scale from 750 to 1000
    maxCareerRating = 750 + Math.round((sparringCount / 5) * 250);
  } else if (hasPadwork) {
    maxCareerRating = 750;
  } else {
    maxCareerRating = 700;
  }

  const careerRating = Math.min(Math.max(rawCareerRating, 0), maxCareerRating);

  const careerBreakdown = {
    groups,
    detail,
    rating: careerRating,
    trainingConsistency,
    crossRoundStamina,
  };

  await supabase
    .from('profiles')
    .update({
      career_rating: careerRating,
      career_breakdown: careerBreakdown,
      total_rounds: rounds.length,
    })
    .eq('user_id', userId);
}
