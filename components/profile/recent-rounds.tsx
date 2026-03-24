import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { Card } from '@/components/ui/card';
import { Round } from '@/lib/types';
import { getRatingTier } from '@/lib/rating';

interface RecentRoundsProps {
  rounds: Round[];
  onRoundPress: (id: string) => void;
}

export function RecentRounds({ rounds, onRoundPress }: RecentRoundsProps) {
  if (rounds.length === 0) return null;

  return (
    <Card style={styles.container}>
      <Text style={styles.title}>Recent Rounds</Text>
      {rounds.map((round) => {
        const tier = round.rating ? getRatingTier(round.rating) : null;
        const date = new Date(round.created_at);
        const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });

        return (
          <TouchableOpacity
            key={round.id}
            style={styles.row}
            onPress={() => onRoundPress(round.id)}
            activeOpacity={0.7}
          >
            <View style={styles.left}>
              <Text style={styles.type}>{round.type}</Text>
              <Text style={styles.date}>{dateStr}</Text>
            </View>
            {tier && round.rating !== null && (
              <Text style={[styles.rating, { color: tier.color }]}>{round.rating}</Text>
            )}
          </TouchableOpacity>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  type: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    textTransform: 'capitalize',
  },
  date: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  rating: {
    fontSize: 18,
    fontWeight: '800',
  },
});
