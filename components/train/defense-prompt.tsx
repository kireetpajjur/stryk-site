import { Text, StyleSheet } from 'react-native';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';
import { Spacing } from '@/constants/theme';
import { DefensePrompt as DefensePromptType } from '@/lib/types';

interface DefensePromptProps {
  prompt: DefensePromptType | null;
}

export function DefensePromptDisplay({ prompt }: DefensePromptProps) {
  if (!prompt) return null;

  return (
    <Animated.View
      key={prompt.id}
      entering={ZoomIn.springify().damping(18).stiffness(200)}
      exiting={FadeOut.duration(150)}
      style={styles.container}
    >
      <Text
        style={[styles.command, { color: prompt.color }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
      >
        {prompt.command}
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
  command: {
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: 4,
    textAlign: 'center',
  },
});
