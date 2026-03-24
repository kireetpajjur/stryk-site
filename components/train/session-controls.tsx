import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/theme';
import { SessionState } from '@/lib/types';

interface SessionControlsProps {
  state: SessionState;
  onStart: () => void;
  onStop: () => void;
}

export function SessionControls({ state, onStart, onStop }: SessionControlsProps) {
  if (state === 'idle') {
    return (
      <TouchableOpacity style={styles.startButton} onPress={onStart} activeOpacity={0.7}>
        <Text style={styles.startText}>START</Text>
      </TouchableOpacity>
    );
  }

  if (state === 'active' || state === 'countdown') {
    return (
      <TouchableOpacity style={styles.stopButton} onPress={onStop} activeOpacity={0.7}>
        <Text style={styles.stopText}>STOP</Text>
      </TouchableOpacity>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  startButton: {
    backgroundColor: Colors.accent,
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: 2,
  },
  stopButton: {
    backgroundColor: 'transparent',
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.accent,
  },
  stopText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.accent,
    letterSpacing: 2,
  },
});
