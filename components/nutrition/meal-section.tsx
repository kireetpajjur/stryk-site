import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { MealLog } from '@/lib/nutrition';

interface MealSectionProps {
  title: string;
  meals: MealLog[];
  onRemoveMeal: (id: string) => void;
}

export function MealSection({ title, meals, onRemoveMeal }: MealSectionProps) {
  const [expanded, setExpanded] = useState(true);
  const totalCalories = meals.reduce((sum, m) => sum + (m.calories || 0), 0);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setExpanded((prev) => !prev)}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.title}>{title}</Text>
          {meals.length > 0 && (
            <Text style={styles.count}>{meals.length}</Text>
          )}
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.calories}>{totalCalories} cal</Text>
          <IconSymbol
            name={expanded ? 'chevron.down' : 'chevron.right'}
            size={12}
            color={Colors.textMuted}
          />
        </View>
      </TouchableOpacity>

      {expanded && meals.length > 0 && (
        <View style={styles.items}>
          {meals.map((meal) => (
            <View key={meal.id} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName} numberOfLines={1}>{meal.food_name}</Text>
                <Text style={styles.itemMacros}>
                  {meal.calories} cal · P{Math.round(meal.protein_g)}g · C{Math.round(meal.carbs_g)}g · F{Math.round(meal.fat_g)}g
                </Text>
              </View>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => onRemoveMeal(meal.id)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <IconSymbol name="xmark" size={12} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {expanded && meals.length === 0 && (
        <Text style={styles.emptyText}>No foods logged</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  count: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calories: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF9500',
  },
  items: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  itemMacros: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textMuted,
    paddingHorizontal: Spacing.md,
    paddingBottom: 14,
  },
});
