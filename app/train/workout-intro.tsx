import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ImageSourcePropType,
  ScrollView,
  Modal,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing, BorderRadius, Glass, RatingTiers } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useFighterRating } from '@/hooks/use-fighter-rating';
import { useWeeklySchedule } from '@/hooks/use-weekly-schedule';
import { FighterStance } from '@/lib/types';
import {
  getComboConfig,
  getTempoConfig,
  getDefenseConfig,
  getSparringConfig,
  getMinLevelFromCareerRating,
  ComboSessionConfig,
  TempoSessionConfig,
  DefenseSessionConfig,
  SparringSessionConfig,
} from '@/lib/difficulty';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const IMAGES: Record<string, ImageSourcePropType> = {
  combo: require('@/assets/images/boxing-combo.jpg'),
  tempo: require('@/assets/images/boxing-tempo.jpg'),
  defense: require('@/assets/images/boxing-defense.jpg'),
  cardio: require('@/assets/images/boxing-cardio.jpg'),
  sparring: require('@/assets/images/boxing-sparring.jpg'),
};

interface ModeConfig {
  title: string;
  subtitle: string;
  color: string;
  tint: string;
  route: string;
  imagePosition?: string;
  imageScale?: number;
  imageFit?: 'cover' | 'contain';
  // Static fallbacks for cardio (which has no difficulty config)
  staticRounds?: number;
  staticDuration?: number;
  staticKcal?: number;
}

const MODE_CONFIGS: Record<string, ModeConfig> = {
  combo: {
    title: 'GUIDED\nCOMBO\nWORKOUT',
    subtitle: 'Guided Combos',
    color: Colors.accent,
    tint: 'rgba(255,59,48,0.25)',
    route: '/train/combo-round',
  },
  tempo: {
    title: 'TEMPO\nROUND\nWORKOUT',
    subtitle: 'Tempo Round',
    color: Colors.gold,
    tint: 'rgba(255,149,0,0.25)',
    route: '/train/tempo-round',
  },
  defense: {
    title: 'DEFENSE\n&\nMOVEMENT',
    subtitle: 'Defense Drill',
    color: '#007AFF',
    tint: 'rgba(0,122,255,0.20)',
    route: '/train/defense-drill',
  },
  cardio: {
    title: 'CARDIO\nSESSION',
    subtitle: 'Cardio',
    color: '#34C759',
    tint: 'rgba(52,199,89,0.20)',
    route: '/train/cardio-log',
    imagePosition: 'top',
    imageScale: 1.3,
    staticRounds: 1,
    staticDuration: 0,
    staticKcal: 200,
  },
  sparring: {
    title: 'AI\nSPARRING\nSESSION',
    subtitle: 'AI Sparring',
    color: '#AF52DE',
    tint: 'rgba(175,82,222,0.20)',
    route: '/train/sparring-round',
    imagePosition: '90% center',
  },
};

// Estimate cal from total duration (~11 cal/min for active boxing training)
function estimateCal(durationSeconds: number): number {
  return Math.round((durationSeconds / 60) * 11);
}

// =============================================================================
// INFO CONTENT — detailed breakdown of each training mode
// =============================================================================

interface InfoSection {
  title: string;
  items: { term: string; desc: string }[];
}

interface ModeInfo {
  overview: string;
  sections: InfoSection[];
  tip: string;
}

const MODE_INFO: Record<string, ModeInfo> = {
  combo: {
    overview: 'You\'ll follow voice-called combo sequences on the bag. Combos get harder across 3 rounds with rest between each. AI analyzes whether you execute the right combinations with proper technique.',
    sections: [
      {
        title: 'Punch Notation',
        items: [
          { term: '1 — Jab', desc: 'Lead hand straight punch. Fast, snappy, sets everything up.' },
          { term: '2 — Cross', desc: 'Rear hand straight punch. Power shot, rotate your hips.' },
          { term: '3 — Lead Hook', desc: 'Lead hand hook to the head. Pivot your front foot.' },
          { term: '5/6 — Uppercut', desc: 'Upward punch from either hand. Drive from the legs.' },
          { term: 'b — Body shot', desc: 'Same punch, aimed at the body. Bend your knees, don\'t lean.' },
        ],
      },
      {
        title: 'Round Breakdown',
        items: [
          { term: 'Round 1 — Basic (35s)', desc: 'Single punches and 2-punch combos. Jab, jab-cross, double jab. Find your rhythm.' },
          { term: 'Round 2 — Intermediate (35s)', desc: '3-punch combos. Jab-cross-hook, cross-hook-cross. Focus on flow between punches.' },
          { term: 'Round 3 — Advanced (40s)', desc: '4-5 punch combos. Jab-cross-hook-cross, jab-cross-uppercut-hook. Stay sharp under fatigue.' },
        ],
      },
      {
        title: 'What Gets Scored',
        items: [
          { term: 'Combo Depth', desc: 'How well you execute multi-punch sequences. Complete combos score higher than broken ones.' },
          { term: 'Accuracy', desc: 'Clean contact rate and proper technique on each punch in the sequence.' },
          { term: 'Volume Control', desc: 'Maintaining consistent output throughout all 3 rounds.' },
        ],
      },
    ],
    tip: 'Listen to the callout, visualize the combo, then throw it with intent. Speed comes from relaxation — don\'t tense up.',
  },

  tempo: {
    overview: 'A sustained output round with 4 progressive pace phases. A voice coach calls cues and milestones. Your goal is to match or exceed each phase\'s target PPM while keeping good technique.',
    sections: [
      {
        title: 'Pace Phases',
        items: [
          { term: 'Build Up (0-30s) — 50 PPM', desc: 'Get into your rhythm. Find your stance, start light. About 1 punch every 1.2 seconds.' },
          { term: 'Sustain (30-60s) — 60 PPM', desc: 'Lock in your pace. Consistent output, clean technique. 1 punch per second.' },
          { term: 'Push (60-90s) — 70 PPM', desc: 'Increase output. This is where conditioning matters. Don\'t sacrifice form for speed.' },
          { term: 'Sprint (90-120s) — 80 PPM', desc: 'Empty the tank. Maximum sustainable output. Championship mentality.' },
        ],
      },
      {
        title: 'What Gets Scored',
        items: [
          { term: 'Conditioning', desc: 'Your fatigue curve — can you maintain or increase output across all 4 phases without dropping off?' },
          { term: 'Volume Control', desc: 'How close your actual PPM matches the targets. Consistent, controlled output beats wild bursts.' },
          { term: 'Late-Round Output', desc: 'Your final 30 seconds PPM is scored separately. Finishing strong matters.' },
        ],
      },
      {
        title: 'Coaching Cues',
        items: [
          { term: 'Pace cues', desc: '"Snap those punches!", "Dig to the body!", "Double up the jab!" — technique reminders during work.' },
          { term: 'Push cues', desc: '"Pick it up!", "More output!" — encouragement when you need to increase pace.' },
          { term: 'Milestones', desc: '"Halfway!", "Final sprint!" — time markers so you know where you are.' },
        ],
      },
    ],
    tip: 'Breathe out on every punch. Settle into a rhythm early — it\'s easier to increase a steady pace than to restart after gassing out.',
  },

  defense: {
    overview: 'A 3-phase drill that builds real defensive boxing skill. Starts with basic head movement, adds counter-punching, then combines everything with footwork. Commands are called by voice — react as fast as you can.',
    sections: [
      {
        title: 'Phase 1 — Head Movement (28s)',
        items: [
          { term: 'Slip Left', desc: 'Bend at the waist, move your head off the center line to the left. Like dodging a cross.' },
          { term: 'Slip Right', desc: 'Same movement to the right. Dodge a jab. Keep your eyes on the opponent.' },
          { term: 'Roll Under', desc: 'Bend your knees and roll under a hook. U-shaped motion, come up on the other side ready to punch.' },
          { term: 'Duck', desc: 'Drop your level by bending your knees. Tuck your chin. Come straight back up.' },
          { term: 'Pull Back', desc: 'Shift your weight to the back foot, pulling your head out of range. Snap back to position.' },
          { term: 'Catch', desc: 'Bring your glove to your temple/cheek to catch an incoming punch. Keep the other hand ready.' },
        ],
      },
      {
        title: 'Phase 2 — Defense + Counter (30s)',
        items: [
          { term: 'Slip Left, Cross', desc: 'Slip the punch then immediately fire your cross. The slip loads your rear hand — use it.' },
          { term: 'Slip Right, Hook', desc: 'Slip then come back with a lead hook. Your body rotation powers the counter.' },
          { term: 'Roll, Hook', desc: 'Roll under a hook, come up throwing your own hook. Classic counter-punching.' },
          { term: 'Duck, Body Hook', desc: 'Duck a head shot, counter to the body while you\'re low. Dig it in.' },
          { term: 'Pull Back, Jab', desc: 'Pull out of range then snap the jab back in as they fall short.' },
          { term: 'Catch, Cross', desc: 'Catch the punch on your glove, immediately fire the cross over the top.' },
        ],
      },
      {
        title: 'Phase 3 — Footwork + Defense (32s)',
        items: [
          { term: 'Pivot Left / Right', desc: 'Plant your lead foot and swing your rear foot to change your angle. Creates new attack angles.' },
          { term: 'Lateral Left / Right', desc: 'Side-step movement. Shift both feet laterally, maintaining your stance width.' },
          { term: 'Angle Left/Right + Punch', desc: 'Step to an angle and throw. Combines movement with offense — don\'t just move, make them pay.' },
          { term: 'Step Back, Jab', desc: 'Create distance then fire the jab. Controls range and keeps them honest.' },
          { term: 'Slip + Pivot', desc: 'Slip the punch and pivot to a new angle simultaneously. Advanced combination movement.' },
        ],
      },
      {
        title: 'What Gets Scored',
        items: [
          { term: 'Defense & Movement', desc: 'Head movement quality, reaction speed, and footwork mechanics. This is the primary metric.' },
          { term: 'Footwork Score', desc: 'Lateral movement, pivoting technique, stance discipline, and balance. Scored 0-100 on every round.' },
        ],
      },
    ],
    tip: 'Stay on the balls of your feet. Return to your fighting stance between every movement. Speed comes from small, efficient movements — don\'t over-commit.',
  },

  sparring: {
    overview: 'The AI announces attacks via voice, gives you a window to defend, then signals an opening for you to counter-punch. Attacks are drawn from a mixed pool — jabs, hooks, body shots, counter punches, and switch-stance attacks — so you never know what\'s coming next.',
    sections: [
      {
        title: 'Attack/Defend/Counter Cycle',
        items: [
          { term: 'Gap', desc: 'Brief breathing pause between cycles. Recover, reset your stance, stay ready.' },
          { term: 'Attack (Incoming)', desc: 'AI announces an attack with voice + visual. You have a timed window to defend — slip, duck, block, or pull back.' },
          { term: 'Counter (Opening)', desc: 'After a brief pause, the coach signals an opening. Throw your counter-punch — jab, cross, hook, or combo.' },
        ],
      },
      {
        title: 'Round Pacing',
        items: [
          { term: 'Opening (0–30s)', desc: 'Slower attacks, basic difficulty, generous gaps. Find your range and settle in.' },
          { term: 'Mid-Round (30s–last 30s)', desc: 'Normal pace, full difficulty pool. Real sparring intensity.' },
          { term: 'Late-Round (last 30s)', desc: 'Fastest attacks, shortest gaps, maximum pressure. Championship rounds.' },
        ],
      },
      {
        title: 'What Gets Scored',
        items: [
          { term: 'Defense Response (25%)', desc: 'How well you react to incoming attacks. Slips, catches, defensive responsibility.' },
          { term: 'Counter Accuracy (25%)', desc: 'Timing, accuracy, and volume of your counter-punches.' },
          { term: 'Punch Output (20%)', desc: 'Work rate during counter windows. Stay active.' },
          { term: 'Composure (15%)', desc: 'Maintaining consistent output under pressure across rounds.' },
          { term: 'Ring Generalship (15%)', desc: 'Overall ring control, positioning, and tactical awareness.' },
        ],
      },
    ],
    tip: 'Defense first, counter second. Don\'t rush your counter — a clean, well-timed shot beats a wild flurry every time. Stay in your stance between cycles.',
  },

  cardio: {
    overview: 'Log external cardio activities like jump rope, shadow boxing, running, cycling, and more. Use a stopwatch timer or manually enter your session duration. Each session improves your cardio conditioning rating.',
    sections: [
      {
        title: 'Activity Types',
        items: [
          { term: 'Jump Rope', desc: 'Extremely boxing-relevant. Builds rhythm, footwork, and cardio endurance. Highest conditioning gains.' },
          { term: 'Shadow Boxing', desc: 'Practice combinations and movement without a bag. Great for technique and conditioning.' },
          { term: 'Burpees', desc: 'Full body explosive movement. Builds strength-endurance and mental toughness.' },
          { term: 'Running', desc: 'Classic roadwork. Builds aerobic base and mental discipline.' },
          { term: 'Treadmill', desc: 'Indoor running alternative. Same cardio benefits with controlled environment.' },
          { term: 'Cycling', desc: 'Low-impact cardio. Good for active recovery days and building aerobic base.' },
        ],
      },
      {
        title: 'What Gets Scored',
        items: [
          { term: 'Cardio Conditioning', desc: 'Your cardio conditioning rating improves with each session. Boxing-relevant activities give bigger gains.' },
          { term: 'Duration Matters', desc: 'Longer sessions give more gains. Sweet spot is 20-45 minutes. Diminishing returns above 60 minutes.' },
          { term: 'Career Impact', desc: 'Cardio conditioning directly influences your overall Conditioning group score (25% weight).' },
        ],
      },
    ],
    tip: 'Consistency beats intensity. 3-4 moderate cardio sessions per week will improve your conditioning faster than one brutal session.',
  },
};

// =============================================================================
// DIFFICULTY LEVELS — descriptions for the info modal dropdown
// =============================================================================

interface LevelInfo {
  level: number;
  label: string;
  ratingRange: string;
  description: string;
  details: { combo: string; tempo: string; defense: string; sparring: string };
}

const LEVEL_INFO: LevelInfo[] = [
  {
    level: 1,
    label: 'Beginner',
    ratingRange: 'Novice (0–199)',
    description: 'Building fundamentals. Shorter rounds with simpler sequences and generous rest. Focus on learning the basics with proper form.',
    details: {
      combo: '2 rounds, 30s each. Basic single punches and 2-punch combos. Longer gaps between callouts.',
      tempo: '3 phases, 25s each. Lower PPM targets (35–55). Focus on finding your rhythm.',
      defense: '2 phases, 25s each. Basic head movement commands. Longer reaction windows.',
      sparring: '2 rounds, 90s each. Basic attacks only, 3s defense windows, generous gaps. Learn the cycle.',
    },
  },
  {
    level: 2,
    label: 'Developing',
    ratingRange: 'Amateur (200–399)',
    description: 'Growing your skills. More rounds with increasing complexity. You\'re starting to string things together.',
    details: {
      combo: '3 rounds, 30–35s. Mix of basic and intermediate combos. Tighter gaps between callouts.',
      tempo: '4 phases, 28s each. Moderate PPM targets (40–70). Building sustained output.',
      defense: '3 phases, 25–28s. Head movement plus basic counters. Moderate reaction windows.',
      sparring: '2 rounds, 90s each. Mixed basic/intermediate attacks, 2.5s defense windows. Tighter pacing.',
    },
  },
  {
    level: 3,
    label: 'Intermediate',
    ratingRange: 'Contender (400–599)',
    description: 'Solid all-around fighter. Full sessions with progressive difficulty. You can handle complex combinations and sustained pressure.',
    details: {
      combo: '3 rounds, 35–40s. Full difficulty progression (basic → intermediate → advanced). Standard pace.',
      tempo: '4 phases, 30s each. PPM targets 50–80. Real conditioning test with strong push phase.',
      defense: '3 phases, 28–32s. Head movement, counters, and footwork. Quicker reaction demands.',
      sparring: '2 rounds, 100s each. Intermediate attacks, 2s defense windows. Real sparring pace.',
    },
  },
  {
    level: 4,
    label: 'Advanced',
    ratingRange: 'Fighter (600–799)',
    description: 'High-level competitor. Longer rounds with less rest. Complex sequences at high speed. Your conditioning and reactions are tested hard.',
    details: {
      combo: '4 rounds, 35–40s. All intermediate and advanced combos. Fast-paced callouts with minimal gaps.',
      tempo: '4 phases, 32s each. Demanding PPM targets (55–90). Sprint phases that push your limits.',
      defense: '3 phases, 32–36s. All drill types combined. Tight reaction windows. No easy reps.',
      sparring: '2 rounds, 105s each. Advanced attacks in round 2. 1.6s defense windows, 25s rest.',
    },
  },
  {
    level: 5,
    label: 'Elite',
    ratingRange: 'Elite / Champion (800+)',
    description: 'Championship level. Maximum rounds, maximum intensity, minimal rest. Only the best can complete these sessions cleanly.',
    details: {
      combo: '4 rounds, 40s each. Advanced combos throughout. Relentless pace with minimal recovery.',
      tempo: '5 phases, 30s each. PPM targets 60–100. Extended sprint demands champion conditioning.',
      defense: '3 phases, 35–40s. Full defensive repertoire at fight-speed intervals. Elite reflexes required.',
      sparring: '2 rounds, 110s each. Advanced attacks throughout. 1.2s defense windows, 20s rest. Fight speed.',
    },
  },
];

function DifficultyLevelsDropdown({ accentColor, currentLevel, mode }: { accentColor: string; currentLevel: number; mode: string }) {
  const [expandedLevel, setExpandedLevel] = useState<number | null>(null);

  const toggleLevel = (level: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedLevel(expandedLevel === level ? null : level);
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: accentColor }]}>
        DIFFICULTY LEVELS
      </Text>
      {LEVEL_INFO.map((info) => {
        const isExpanded = expandedLevel === info.level;
        const isCurrent = info.level === currentLevel;
        const modeDetail = info.details[mode as keyof typeof info.details];

        return (
          <TouchableOpacity
            key={info.level}
            style={[
              dlStyles.levelItem,
              isCurrent && { borderColor: accentColor + '30' },
              isExpanded && dlStyles.levelItemExpanded,
            ]}
            onPress={() => toggleLevel(info.level)}
            activeOpacity={0.7}
          >
            {/* Header row */}
            <View style={dlStyles.levelHeader}>
              <View style={dlStyles.levelLeft}>
                <View style={[
                  dlStyles.levelNumberBg,
                  isCurrent
                    ? { backgroundColor: accentColor + '25' }
                    : { backgroundColor: 'rgba(255,255,255,0.05)' },
                ]}>
                  <Text style={[
                    dlStyles.levelNumber,
                    isCurrent ? { color: accentColor } : { color: Colors.textMuted },
                  ]}>
                    {info.level}
                  </Text>
                </View>
                <View style={dlStyles.levelTitleBlock}>
                  <View style={dlStyles.levelTitleRow}>
                    <Text style={[
                      dlStyles.levelLabel,
                      isCurrent && { color: Colors.text },
                    ]}>
                      {info.label}
                    </Text>
                    {isCurrent && (
                      <View style={[dlStyles.currentBadge, { backgroundColor: accentColor + '20' }]}>
                        <Text style={[dlStyles.currentBadgeText, { color: accentColor }]}>YOU</Text>
                      </View>
                    )}
                  </View>
                  <Text style={dlStyles.levelRange}>{info.ratingRange}</Text>
                </View>
              </View>
              <IconSymbol
                name={isExpanded ? 'chevron.down' : 'chevron.right'}
                size={12}
                color={Colors.textMuted}
              />
            </View>

            {/* Expanded content */}
            {isExpanded && (
              <View style={dlStyles.levelBody}>
                <Text style={dlStyles.levelDesc}>{info.description}</Text>
                {modeDetail && (
                  <View style={dlStyles.modeDetailCard}>
                    <Text style={[dlStyles.modeDetailLabel, { color: accentColor }]}>
                      THIS MODE AT LEVEL {info.level}
                    </Text>
                    <Text style={dlStyles.modeDetailText}>{modeDetail}</Text>
                  </View>
                )}
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// =============================================================================
// CARDIO BOOST DROPDOWN — shows which activities and durations give biggest gains
// =============================================================================

interface CardioBoostActivity {
  label: string;
  baseGain: number;
  tier: string;
}

const CARDIO_BOOST_ACTIVITIES: CardioBoostActivity[] = [
  { label: 'Jump Rope', baseGain: 3.5, tier: 'Best' },
  { label: 'Shadow Boxing', baseGain: 3.0, tier: 'Great' },
  { label: 'Burpees', baseGain: 3.0, tier: 'Great' },
  { label: 'Running', baseGain: 2.5, tier: 'Good' },
  { label: 'Treadmill', baseGain: 2.5, tier: 'Good' },
  { label: 'Cycling', baseGain: 2.0, tier: 'Moderate' },
  { label: 'Other', baseGain: 1.5, tier: 'Base' },
];

const DURATION_TIERS = [
  { range: 'Under 10 min', multiplier: '0.5x', desc: 'Minimal gains — good for quick warm-ups only' },
  { range: '10–20 min', multiplier: '0.75x', desc: 'Light session — decent gains for shorter workouts' },
  { range: '20–30 min', multiplier: '1.0x', desc: 'Solid session — baseline full-value gains' },
  { range: '30–45 min', multiplier: '1.15x', desc: 'Sweet spot — bonus gains for sustained effort' },
  { range: '45–60 min', multiplier: '1.25x', desc: 'Extended session — strong bonus for endurance' },
  { range: '60+ min', multiplier: '1.3x', desc: 'Marathon session — maximum duration bonus' },
];

function CardioBoostDropdown({ accentColor }: { accentColor: string }) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const toggle = (section: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedSection(expandedSection === section ? null : section);
  };

  const tierColor = (tier: string) => {
    switch (tier) {
      case 'Best': return '#34C759';
      case 'Great': return Colors.gold;
      case 'Good': return '#007AFF';
      case 'Moderate': return Colors.textSecondary;
      default: return Colors.textMuted;
    }
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: accentColor }]}>
        CONDITIONING BOOST GUIDE
      </Text>

      {/* Activities dropdown */}
      <TouchableOpacity
        style={[
          cbStyles.dropdownItem,
          expandedSection === 'activities' && cbStyles.dropdownItemExpanded,
        ]}
        onPress={() => toggle('activities')}
        activeOpacity={0.7}
      >
        <View style={cbStyles.dropdownHeader}>
          <View style={cbStyles.dropdownHeaderLeft}>
            <View style={[cbStyles.iconBg, { backgroundColor: accentColor + '20' }]}>
              <IconSymbol name="flame.fill" size={16} color={accentColor} />
            </View>
            <View>
              <Text style={cbStyles.dropdownTitle}>Activity Rankings</Text>
              <Text style={cbStyles.dropdownSubtitle}>Which exercises give the biggest boost</Text>
            </View>
          </View>
          <IconSymbol
            name={expandedSection === 'activities' ? 'chevron.down' : 'chevron.right'}
            size={12}
            color={Colors.textMuted}
          />
        </View>

        {expandedSection === 'activities' && (
          <View style={cbStyles.dropdownBody}>
            {CARDIO_BOOST_ACTIVITIES.map((activity, idx) => (
              <View
                key={activity.label}
                style={[
                  cbStyles.activityRow,
                  idx < CARDIO_BOOST_ACTIVITIES.length - 1 && cbStyles.activityRowBorder,
                ]}
              >
                <View style={cbStyles.activityLeft}>
                  <Text style={cbStyles.activityRank}>#{idx + 1}</Text>
                  <Text style={cbStyles.activityName}>{activity.label}</Text>
                </View>
                <View style={cbStyles.activityRight}>
                  <View style={[cbStyles.tierBadge, { backgroundColor: tierColor(activity.tier) + '20' }]}>
                    <Text style={[cbStyles.tierText, { color: tierColor(activity.tier) }]}>
                      {activity.tier}
                    </Text>
                  </View>
                  <Text style={cbStyles.gainText}>+{activity.baseGain}</Text>
                </View>
              </View>
            ))}
            <Text style={cbStyles.footnote}>
              Base gain per session. Boxing-relevant activities (jump rope, shadow boxing) give the highest conditioning boost.
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Duration dropdown */}
      <TouchableOpacity
        style={[
          cbStyles.dropdownItem,
          expandedSection === 'duration' && cbStyles.dropdownItemExpanded,
        ]}
        onPress={() => toggle('duration')}
        activeOpacity={0.7}
      >
        <View style={cbStyles.dropdownHeader}>
          <View style={cbStyles.dropdownHeaderLeft}>
            <View style={[cbStyles.iconBg, { backgroundColor: accentColor + '20' }]}>
              <IconSymbol name="timer" size={16} color={accentColor} />
            </View>
            <View>
              <Text style={cbStyles.dropdownTitle}>Duration Multipliers</Text>
              <Text style={cbStyles.dropdownSubtitle}>How session length affects gains</Text>
            </View>
          </View>
          <IconSymbol
            name={expandedSection === 'duration' ? 'chevron.down' : 'chevron.right'}
            size={12}
            color={Colors.textMuted}
          />
        </View>

        {expandedSection === 'duration' && (
          <View style={cbStyles.dropdownBody}>
            {DURATION_TIERS.map((tier, idx) => (
              <View
                key={tier.range}
                style={[
                  cbStyles.durationRow,
                  idx < DURATION_TIERS.length - 1 && cbStyles.activityRowBorder,
                ]}
              >
                <View style={cbStyles.durationTop}>
                  <Text style={cbStyles.durationRange}>{tier.range}</Text>
                  <Text style={[
                    cbStyles.multiplierText,
                    parseFloat(tier.multiplier) >= 1.15 && { color: '#34C759' },
                    parseFloat(tier.multiplier) < 1.0 && { color: Colors.textMuted },
                  ]}>
                    {tier.multiplier}
                  </Text>
                </View>
                <Text style={cbStyles.durationDesc}>{tier.desc}</Text>
              </View>
            ))}
            <Text style={cbStyles.footnote}>
              Multiplier is applied to the base gain. Example: Jump rope for 30-45 min = 3.5 × 1.15 = ~4.0 base gain per session.
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

function formatDuration(seconds: number): number {
  return Math.ceil(seconds / 60);
}

function getStanceTip(stance: FighterStance | null, mode: string): string | null {
  if (!stance || stance === 'not_sure') return null;

  const tips: Record<string, Record<string, string>> = {
    orthodox: {
      combo: 'Snap your left jab to set the range, then rotate your hips into the right cross. Power comes from the back foot.',
      defense: 'Slip right to dodge the jab, slip left for the cross. Each slip loads your rear right hand for a counter.',
      tempo: 'Keep your left jab pumping to maintain rhythm. Use it as a metronome between power shots.',
      sparring: 'Circle to your left (away from their power hand). Use your jab to control distance and set up the cross.',
    },
    southpaw: {
      combo: 'Your left cross is your power punch — load it from the hips. Your lead right jab comes from an angle most fighters aren\'t used to.',
      defense: 'Most opponents are orthodox — circle right to neutralize their cross. Your angle is your biggest defensive advantage.',
      tempo: 'Your right jab is faster from southpaw. Use it to keep output high during sustain phases without burning energy.',
      sparring: 'Step your lead foot outside their lead foot to dominate the angle. From there, your left cross has a clear path.',
    },
    switch: {
      combo: 'Use stance switches between combos to throw from different angles. Switch mid-combo once you feel comfortable.',
      defense: 'Switch stance after slipping to completely change your defensive angle. It makes you unpredictable.',
      tempo: 'Switch stances every 15-20 seconds to distribute fatigue evenly and keep your output balanced.',
      sparring: 'Switch stance to counter their adjustments. When they figure out your rhythm from one side, change it.',
    },
  };

  return tips[stance]?.[mode] ?? null;
}

export default function WorkoutIntroScreen() {
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode: string }>();
  const config = MODE_CONFIGS[mode || 'combo'];
  const [showInfo, setShowInfo] = useState(false);
  const { comboOffenseRating, tempoEnduranceRating, defenseDrillRating, careerRating } = useFighterRating();
  const { stance } = useWeeklySchedule();
  const stanceTip = getStanceTip(stance, mode || 'combo');

  if (!config) {
    router.back();
    return null;
  }

  const info = MODE_INFO[mode || 'combo'];

  // Compute difficulty config based on mode-specific progressive rating
  const modeRatingMap: Record<string, number> = {
    combo: comboOffenseRating,
    tempo: tempoEnduranceRating,
    defense: defenseDrillRating,
    sparring: defenseDrillRating,
  };
  const modeRating = modeRatingMap[mode || 'combo'] ?? 66;

  const difficultyConfig = mode === 'combo'
    ? getComboConfig(modeRating, careerRating)
    : mode === 'tempo'
    ? getTempoConfig(modeRating, careerRating)
    : mode === 'defense'
    ? getDefenseConfig(modeRating, careerRating)
    : mode === 'sparring'
    ? getSparringConfig(modeRating, careerRating)
    : null;

  // Dynamic stats from difficulty config (or static fallbacks for cardio)
  const displayRounds = difficultyConfig
    ? ('numRounds' in difficultyConfig ? difficultyConfig.numRounds : ('numPhases' in difficultyConfig ? difficultyConfig.numPhases : 0))
    : config.staticRounds ?? 1;
  const displayDuration = difficultyConfig ? difficultyConfig.totalDuration : config.staticDuration ?? 0;
  const displayCal = difficultyConfig ? estimateCal(difficultyConfig.totalDuration) : config.staticKcal ?? 200;

  const handleStart = () => {
    if (difficultyConfig) {
      router.replace({
        pathname: config.route as any,
        params: {
          configJson: JSON.stringify(difficultyConfig),
          ...(stance && stance !== 'not_sure' ? { stance } : {}),
        },
      });
    } else {
      router.replace(config.route as any);
    }
  };

  return (
    <View style={styles.container}>
      {/* Background image */}
      <Image
        source={IMAGES[mode || 'combo']}
        style={[
          StyleSheet.absoluteFill,
          config.imageScale ? { transform: [{ scale: config.imageScale }] } : undefined,
        ]}
        contentFit={config.imageFit || 'cover'}
        contentPosition={(config.imagePosition || 'center') as any}
      />

      {/* Dark gradient overlay — heavy throughout for dark background */}
      <LinearGradient
        colors={['rgba(0,0,0,0.7)', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.75)', 'rgba(0,0,0,0.95)']}
        locations={[0, 0.3, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Accent bar top-left */}
      <View style={[styles.accentBar, { backgroundColor: config.color }]} />

      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {/* Back button */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={24} color={Colors.text} />
        </TouchableOpacity>

        {/* Content - pushed to lower half */}
        <View style={styles.content}>
          {/* Subtitle */}
          <Text style={[styles.subtitle, { color: config.color }]}>{config.subtitle}</Text>

          {/* Level badge */}
          {difficultyConfig && (
            <View style={styles.levelBadge}>
              <Text style={styles.levelBadgeText}>
                LVL {difficultyConfig.level} · {difficultyConfig.label}
              </Text>
            </View>
          )}

          {/* Large title */}
          <Text style={styles.title}>{config.title}</Text>
        </View>

        {/* Bottom section */}
        <View style={styles.bottom}>
          {/* Stats row */}
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{displayRounds}</Text>
              <Text style={styles.statLabel}>
                {mode === 'defense' ? 'phases' : mode === 'tempo' ? 'phases' : mode === 'cardio' ? 'session' : 'rnds'}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{displayDuration > 0 ? formatDuration(displayDuration) : 'Flex'}</Text>
              <Text style={styles.statLabel}>{displayDuration > 0 ? 'min' : 'time'}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>~{displayCal}</Text>
              <Text style={styles.statLabel}>cal</Text>
            </View>
          </View>

          {/* Buttons */}
          <View style={styles.buttonsRow}>
            <TouchableOpacity
              style={styles.infoButton}
              onPress={() => setShowInfo(true)}
              activeOpacity={0.7}
            >
              <IconSymbol name="info.circle" size={18} color={Colors.textSecondary} />
              <Text style={styles.infoButtonText}>See info</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.startButton, { backgroundColor: config.color }]}
              onPress={handleStart}
              activeOpacity={0.8}
            >
              <Text style={styles.startButtonText}>Start workout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      {/* Info Modal */}
      <Modal
        visible={showInfo}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowInfo(false)}
      >
        <View style={styles.modalContainer}>
          <SafeAreaView style={styles.modalSafe} edges={['top', 'bottom']}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalSubtitle, { color: config.color }]}>
                  {config.subtitle}
                </Text>
                <Text style={styles.modalTitle}>How It Works</Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowInfo(false)}
              >
                <IconSymbol name="xmark" size={16} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Modal Content */}
            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Overview */}
              <Text style={styles.overviewText}>{info.overview}</Text>

              {/* Sections */}
              {info.sections.map((section, sIdx) => (
                <View key={sIdx} style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: config.color }]}>
                    {section.title}
                  </Text>
                  {section.items.map((item, iIdx) => (
                    <View
                      key={iIdx}
                      style={[
                        styles.infoItem,
                        iIdx < section.items.length - 1 && styles.infoItemBorder,
                      ]}
                    >
                      <Text style={styles.infoTerm}>{item.term}</Text>
                      <Text style={styles.infoDesc}>{item.desc}</Text>
                    </View>
                  ))}
                </View>
              ))}

              {/* Difficulty Levels Dropdown — only for modes with difficulty config */}
              {mode !== 'cardio' && difficultyConfig && (
                <DifficultyLevelsDropdown
                  accentColor={config.color}
                  currentLevel={difficultyConfig.level}
                  mode={mode || 'combo'}
                />
              )}

              {/* Cardio Boost Guide — only for cardio mode */}
              {mode === 'cardio' && (
                <CardioBoostDropdown accentColor={config.color} />
              )}

              {/* Tip */}
              <View style={[styles.tipCard, { borderLeftColor: config.color }]}>
                <Text style={[styles.tipLabel, { color: config.color }]}>PRO TIP</Text>
                <Text style={styles.tipText}>{info.tip}</Text>
              </View>

              {/* Stance Tip */}
              {stanceTip && (
                <View style={[styles.tipCard, { borderLeftColor: Colors.gold, marginTop: Spacing.sm }]}>
                  <Text style={[styles.tipLabel, { color: Colors.gold }]}>STANCE TIP</Text>
                  <Text style={styles.tipText}>{stanceTip}</Text>
                </View>
              )}

              <View style={{ height: 32 }} />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  safeArea: {
    flex: 1,
  },
  accentBar: {
    position: 'absolute',
    top: 0,
    left: 24,
    width: 4,
    height: 120,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    zIndex: 1,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.md,
    marginTop: Spacing.sm,
  },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: Spacing.sm,
  },
  levelBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: Spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  levelBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: '#FFFFFF',
  },
  title: {
    fontSize: 52,
    fontWeight: '900',
    color: Colors.text,
    lineHeight: 56,
    letterSpacing: -1,
  },
  bottom: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    gap: Spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: Spacing.lg,
  },
  stat: {
    alignItems: 'center',
    minWidth: 50,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  buttonsRow: {
    gap: Spacing.sm,
  },
  infoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  infoButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  startButton: {
    height: 56,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },

  // ── Modal ──
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalSafe: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  modalSubtitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 4,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  modalScroll: {
    flex: 1,
  },
  modalContent: {
    padding: Spacing.lg,
  },
  overviewText: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: Spacing.lg,
  },

  // Sections
  section: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: Spacing.md,
  },
  infoItem: {
    paddingVertical: 10,
  },
  infoItemBorder: {
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  infoTerm: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 3,
  },
  infoDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },

  // Tip
  tipCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    borderLeftWidth: 3,
    padding: Spacing.md,
    marginTop: Spacing.sm,
  },
  tipLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: Spacing.sm,
  },
  tipText: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});

// ── Cardio Boost Dropdown styles ──

const cbStyles = StyleSheet.create({
  dropdownItem: {
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Glass.border,
    marginBottom: 8,
    overflow: 'hidden',
  },
  dropdownItemExpanded: {
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  dropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  dropdownHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBg: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  dropdownSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: 1,
  },
  dropdownBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 0,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  activityRowBorder: {
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  activityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  activityRank: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textMuted,
    width: 24,
  },
  activityName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  activityRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tierBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tierText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  gainText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    minWidth: 32,
    textAlign: 'right',
  },
  durationRow: {
    paddingVertical: 10,
  },
  durationTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  durationRange: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  multiplierText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  durationDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  footnote: {
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 16,
    marginTop: 10,
    fontStyle: 'italic',
  },
});

// ── Difficulty Levels Dropdown styles ──

const dlStyles = StyleSheet.create({
  levelItem: {
    backgroundColor: Glass.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Glass.border,
    marginBottom: 8,
    overflow: 'hidden',
  },
  levelItemExpanded: {
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  levelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  levelLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  levelNumberBg: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelNumber: {
    fontSize: 16,
    fontWeight: '900',
  },
  levelTitleBlock: {
    flex: 1,
  },
  levelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  levelLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  currentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  currentBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  levelRange: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textMuted,
    marginTop: 2,
  },
  levelBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 0,
  },
  levelDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    marginBottom: 10,
  },
  modeDetailCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  modeDetailLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  modeDetailText: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
});
