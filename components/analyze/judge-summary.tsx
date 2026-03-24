import { Text, StyleSheet } from 'react-native';
import { Colors, Spacing } from '@/constants/theme';
import { Card } from '@/components/ui/card';

interface JudgeSummaryProps {
  summary: string;
}

export function JudgeSummary({ summary }: JudgeSummaryProps) {
  return (
    <Card style={styles.container}>
      <Text style={styles.title}>{"Judge's Assessment"}</Text>
      <Text style={styles.summary}>{summary}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.gold,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.gold,
    marginBottom: Spacing.sm,
  },
  summary: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 22,
    fontStyle: 'italic',
  },
});
