import { Text, View, StyleSheet } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { useEffect } from 'react';
import { Spacing, Colors } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';

export type SparringCycleState = 'gap' | 'attack' | 'counter';

interface SparringPromptProps {
  cycleState: SparringCycleState;
  attackCallout: string | null;
  defenseHint: string | null;
  counterCue: string | null;
  defenseCount: number;
  counterCount: number;
}

function ShakeWrapper({ children }: { children: React.ReactNode }) {
  const translateX = useSharedValue(0);

  useEffect(() => {
    translateX.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(-6, { duration: 50 }),
      withTiming(6, { duration: 50 }),
      withTiming(-3, { duration: 50 }),
      withTiming(0, { duration: 50 }),
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}

export function SparringPromptDisplay({
  cycleState,
  attackCallout,
  defenseHint,
  counterCue,
  defenseCount,
  counterCount,
}: SparringPromptProps) {
  if (cycleState === 'attack' && attackCallout) {
    return (
      <Animated.View
        key={`attack-${attackCallout}`}
        entering={FadeIn.duration(150)}
        exiting={FadeOut.duration(150)}
        style={styles.container}
      >
        <View style={styles.attackIconCircle}>
          <IconSymbol name="shield.fill" size={48} color="#FF3B30" />
        </View>
        <ShakeWrapper>
          <Text style={styles.stateLabel}>INCOMING</Text>
          <Text style={styles.attackCallout} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
            {attackCallout}
          </Text>
          {defenseHint && (
            <Text style={styles.defenseHint} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
              {defenseHint}
            </Text>
          )}
        </ShakeWrapper>
      </Animated.View>
    );
  }

  if (cycleState === 'counter' && counterCue) {
    return (
      <Animated.View
        key={`counter-${counterCue}`}
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(150)}
        style={styles.container}
      >
        <View style={styles.counterIconCircle}>
          <IconSymbol name="bolt.fill" size={48} color="#2ECC71" />
        </View>
        <Text style={styles.openingLabel}>OPENING!</Text>
        <Text style={styles.counterCue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
          {counterCue}
        </Text>
        <Text style={styles.counterHint}>Throw your counter</Text>
      </Animated.View>
    );
  }

  // Gap state — show tallies
  return (
    <View style={styles.gapContainer}>
      <View style={styles.tallyRow}>
        <View style={styles.tallyBox}>
          <Text style={styles.tallyValue}>{defenseCount}</Text>
          <Text style={styles.tallyLabel}>DEFENDED</Text>
        </View>
        <View style={styles.tallyBox}>
          <Text style={styles.tallyValue}>{counterCount}</Text>
          <Text style={styles.tallyLabel}>COUNTERED</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingHorizontal: Spacing.md,
  },
  attackIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,59,48,0.20)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  counterIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(46,204,113,0.20)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  stateLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FF3B30',
    letterSpacing: 3,
    textAlign: 'center',
    marginBottom: 8,
  },
  attackCallout: {
    fontSize: 44,
    fontWeight: '900',
    color: '#FF3B30',
    letterSpacing: 2,
    textAlign: 'center',
  },
  defenseHint: {
    fontSize: 18,
    fontWeight: '700',
    color: '#007AFF',
    textAlign: 'center',
    marginTop: 12,
  },
  openingLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2ECC71',
    letterSpacing: 3,
    textAlign: 'center',
    marginBottom: 8,
  },
  counterCue: {
    fontSize: 48,
    fontWeight: '900',
    color: '#2ECC71',
    letterSpacing: 2,
    textAlign: 'center',
  },
  counterHint: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 10,
  },
  gapContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  tallyRow: {
    flexDirection: 'row',
    gap: 24,
  },
  tallyBox: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 14,
    minWidth: 100,
  },
  tallyValue: {
    fontSize: 32,
    fontWeight: '900',
    color: Colors.text,
  },
  tallyLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginTop: 4,
  },
});
