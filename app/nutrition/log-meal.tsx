import { useState, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FoodSearchResult } from '@/components/nutrition/food-search-result';
import { useNutrition } from '@/hooks/use-nutrition';

type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' },
];

interface FoodResult {
  fdcId: string;
  description: string;
  servingSize?: string;
  servingSizeUnit?: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

const USDA_API_KEY = process.env.EXPO_PUBLIC_USDA_API_KEY || '';

export default function LogMealScreen() {
  const router = useRouter();
  const today = useMemo(getToday, []);
  const { addMeal } = useNutrition(today);

  const [selectedMealType, setSelectedMealType] = useState<MealType>('lunch');
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<FoodResult[]>([]);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const searchFood = useCallback(async (query: string) => {
    if (!query.trim() || query.length < 2) {
      setResults([]);
      return;
    }

    setSearching(true);

    try {
      const url = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${USDA_API_KEY}&query=${encodeURIComponent(query)}&pageSize=15&dataType=Foundation,SR Legacy`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.foods) {
        const parsed: FoodResult[] = data.foods.map((food: any) => {
          const nutrients = food.foodNutrients || [];
          const getNutrient = (id: number) =>
            nutrients.find((n: any) => n.nutrientId === id)?.value || 0;

          return {
            fdcId: food.fdcId?.toString() || '',
            description: food.description || 'Unknown Food',
            servingSize: food.servingSize
              ? `${food.servingSize}${food.servingSizeUnit || 'g'}`
              : '100g',
            calories: Math.round(getNutrient(1008)),
            protein_g: Math.round(getNutrient(1003) * 10) / 10,
            carbs_g: Math.round(getNutrient(1005) * 10) / 10,
            fat_g: Math.round(getNutrient(1004) * 10) / 10,
          };
        });
        setResults(parsed);
      }
    } catch (err) {
      console.error('USDA search error:', err);
      setResults([]);
    }

    setSearching(false);
  }, []);

  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchFood(text), 500);
  }, [searchFood]);

  const handleAddFood = useCallback(async (food: FoodResult) => {
    const result = await addMeal({
      meal_type: selectedMealType,
      food_name: food.description,
      calories: food.calories,
      protein_g: food.protein_g,
      carbs_g: food.carbs_g,
      fat_g: food.fat_g,
      serving_size: food.servingSize,
      api_food_id: food.fdcId,
    });

    if (result?.error) {
      Alert.alert('Error', 'Failed to add food');
    } else {
      Alert.alert('Added', `${food.description} added to ${selectedMealType}`, [
        { text: 'Add More', style: 'default' },
        { text: 'Done', onPress: () => router.back() },
      ]);
    }
  }, [addMeal, selectedMealType, router]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Log Food</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Meal type pills */}
      <View style={styles.mealTypePills}>
        {MEAL_TYPES.map(({ value, label }) => (
          <TouchableOpacity
            key={value}
            style={[styles.pill, selectedMealType === value && styles.pillActive]}
            onPress={() => setSelectedMealType(value)}
          >
            <Text style={[styles.pillText, selectedMealType === value && styles.pillTextActive]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search bar */}
      <View style={styles.searchContainer}>
        <IconSymbol name="magnifyingglass" size={18} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={handleSearchChange}
          placeholder="Search foods..."
          placeholderTextColor={Colors.textMuted}
          autoFocus
          returnKeyType="search"
        />
        {searching && <ActivityIndicator size="small" color="#FF9500" />}
      </View>

      {/* Results */}
      <ScrollView style={styles.results} showsVerticalScrollIndicator={false}>
        {!USDA_API_KEY && (
          <View style={styles.noKeyCard}>
            <Text style={styles.noKeyText}>
              USDA API key not configured. Add EXPO_PUBLIC_USDA_API_KEY to your .env file to enable food search.
            </Text>
          </View>
        )}

        {results.length === 0 && searchQuery.length >= 2 && !searching && (
          <Text style={styles.noResults}>No results found</Text>
        )}

        {results.map((food) => (
          <FoodSearchResult
            key={food.fdcId}
            name={food.description}
            servingSize={food.servingSize}
            calories={food.calories}
            protein_g={food.protein_g}
            carbs_g={food.carbs_g}
            fat_g={food.fat_g}
            onAdd={() => handleAddFood(food)}
          />
        ))}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },

  // Meal type pills
  mealTypePills: {
    flexDirection: 'row' as const,
    paddingHorizontal: Spacing.lg,
    gap: 8,
    paddingBottom: Spacing.sm,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Glass.bg,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  pillActive: {
    backgroundColor: 'rgba(255,149,0,0.15)',
    borderColor: 'rgba(255,149,0,0.3)',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  pillTextActive: {
    color: '#FF9500',
  },

  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.sm,
    backgroundColor: Glass.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Glass.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
  },

  // Results
  results: {
    flex: 1,
  },
  noResults: {
    textAlign: 'center',
    color: Colors.textMuted,
    fontSize: 14,
    paddingVertical: Spacing.xl,
  },
  noKeyCard: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    backgroundColor: 'rgba(255,149,0,0.08)',
    borderRadius: 12,
    padding: Spacing.md,
  },
  noKeyText: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    textAlign: 'center',
  },
});
