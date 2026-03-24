import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing, Glass, BorderRadius } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { getTechniqueById } from '@/constants/technique-details';
import { BoosterCategory } from '@/constants/boosters';

const CATEGORY_COLORS: Record<BoosterCategory, string> = {
  offense: Colors.accent,
  defense: '#007AFF',
  conditioning: '#34C759',
};

const CATEGORY_LABELS: Record<BoosterCategory, string> = {
  offense: 'Offense',
  defense: 'Defense',
  conditioning: 'Conditioning',
};

export default function TechniqueDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const technique = getTechniqueById(id ?? '');

  if (!technique) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <IconSymbol name="chevron.left" size={18} color={Colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>Technique not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const color = CATEGORY_COLORS[technique.category];
  const label = CATEGORY_LABELS[technique.category];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Top bar: back + category chip */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <IconSymbol name="chevron.left" size={18} color={Colors.text} />
          </TouchableOpacity>
          <View style={[styles.categoryChip, { backgroundColor: color + '20' }]}>
            <View style={[styles.categoryDot, { backgroundColor: color }]} />
            <Text style={[styles.categoryChipText, { color }]}>{label}</Text>
          </View>
        </View>

        {/* Title */}
        <Text style={styles.title}>{technique.title}</Text>

        {/* Hero gradient area */}
        <LinearGradient
          colors={[color + '30', color + '08']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroGradient}
        >
          <Text style={styles.heroSummary}>{technique.summary}</Text>
        </LinearGradient>

        {/* Why It Works */}
        <View style={styles.sectionCard}>
          <Text style={[styles.sectionLabel, { color }]}>WHY IT WORKS</Text>
          <Text style={styles.sectionBody}>{technique.whyItWorks}</Text>
        </View>

        {/* How To Do It */}
        <View style={styles.sectionCard}>
          <Text style={[styles.sectionLabel, { color }]}>HOW TO DO IT</Text>
          {technique.howToDoIt.map((step, i) => (
            <View key={i} style={styles.stepRow}>
              <View style={[styles.stepNumber, { backgroundColor: color + '18' }]}>
                <Text style={[styles.stepNumberText, { color }]}>{i + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>

        {/* Common Mistakes */}
        <View style={styles.sectionCard}>
          <Text style={[styles.sectionLabel, { color }]}>COMMON MISTAKES</Text>
          {technique.commonMistakes.map((mistake, i) => (
            <View key={i} style={styles.bulletRow}>
              <View style={styles.bullet} />
              <Text style={styles.bulletText}>{mistake}</Text>
            </View>
          ))}
        </View>

        {/* When To Use It */}
        <View style={styles.sectionCard}>
          <Text style={[styles.sectionLabel, { color }]}>WHEN TO USE IT</Text>
          <Text style={styles.sectionBody}>{technique.whenToUseIt}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// =============================================================================
// STYLES
// =============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Glass.bg,
    borderWidth: 1,
    borderColor: Glass.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  categoryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '700',
  },

  // Title
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -0.5,
    marginBottom: Spacing.md,
  },

  // Hero gradient
  heroGradient: {
    borderRadius: 16,
    padding: 20,
    marginBottom: Spacing.lg,
  },
  heroSummary: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    lineHeight: 22,
  },

  // Section cards
  sectionCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 18,
    marginBottom: Spacing.md,
    gap: 12,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
  },
  sectionBody: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 21,
  },

  // Steps
  stepRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: '800',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 21,
  },

  // Bullets
  bulletRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  bullet: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.textMuted,
    marginTop: 8,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 21,
  },

  // Not found
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundText: {
    fontSize: 16,
    color: Colors.textMuted,
  },
});
