import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { ComboSequence } from '@/lib/types';

interface ComboDisplayProps {
  combo: ComboSequence | null;
}

export function ComboDisplay({ combo }: ComboDisplayProps) {
  if (!combo) return null;

  return (
    <Animated.View
      key={combo.id}
      entering={ZoomIn.springify().damping(18).stiffness(200)}
      exiting={FadeOut.duration(150)}
      style={styles.container}
    >
      <Text style={styles.notation} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
        {combo.notation}
      </Text>
      <Text style={styles.callout} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
        {combo.callout.toUpperCase()}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingHorizontal: Spacing.md,
  },
  notation: {
    fontSize: 72,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: 4,
    textAlign: 'center',
  },
  callout: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.accent,
    marginTop: Spacing.sm,
    letterSpacing: 2,
    textAlign: 'center',
  },
});
