import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/theme';

interface SessionTimerProps {
  formattedTime: string;
  label?: string;
}

export function SessionTimer({ formattedTime, label }: SessionTimerProps) {
  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <Text style={styles.time}>{formattedTime}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 4,
  },
  time: {
    fontSize: 56,
    fontWeight: '200',
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
});
