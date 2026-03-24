import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';

interface FoodSearchResultProps {
  name: string;
  servingSize?: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  onAdd: () => void;
}

export function FoodSearchResult({
  name,
  servingSize,
  calories,
  protein_g,
  carbs_g,
  fat_g,
  onAdd,
}: FoodSearchResultProps) {
  return (
    <View style={styles.container}>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>{name}</Text>
        {servingSize && (
          <Text style={styles.serving}>{servingSize}</Text>
        )}
        <Text style={styles.macros}>
          {calories} cal · P{Math.round(protein_g)}g · C{Math.round(carbs_g)}g · F{Math.round(fat_g)}g
        </Text>
      </View>
      <TouchableOpacity style={styles.addButton} onPress={onAdd} activeOpacity={0.7}>
        <IconSymbol name="plus.circle.fill" size={28} color="#FF9500" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  serving: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  macros: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  addButton: {
    padding: 4,
    marginLeft: Spacing.sm,
  },
});
