import { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass, BorderRadius } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { COMBOS } from '@/constants/combos';
import { useComboMastery } from '@/hooks/use-combo-mastery';
import { getMasteryLevel, getMasteryColor, MasteryLevel, ComboMastery } from '@/lib/combo-mastery';
import { ComboSequence } from '@/lib/types';

const SECTIONS: { label: string; difficulty: 1 | 2 | 3; color: string }[] = [
  { label: 'Basic', difficulty: 1, color: '#34C759' },
  { label: 'Intermediate', difficulty: 2, color: Colors.gold },
  { label: 'Advanced', difficulty: 3, color: Colors.accent },
];

const LEVEL_LABELS: Record<MasteryLevel, string> = {
  locked: 'New',
  attempted: 'Attempted',
  practiced: 'Practiced',
  mastered: 'Mastered',
};

export default function ComboMasteryScreen() {
  const router = useRouter();
  const { store, stats } = useComboMastery();
  const [selectedCombo, setSelectedCombo] = useState<ComboSequence | null>(null);

  const combosByDifficulty = useMemo(() => {
    return SECTIONS.map(section => ({
      ...section,
      combos: COMBOS.filter(c => c.difficulty === section.difficulty),
    }));
  }, []);

  const getMastery = (comboId: string): ComboMastery | null => {
    return store?.combos[comboId] ?? null;
  };

  const selectedMastery = selectedCombo ? getMastery(selectedCombo.id) : null;
  const selectedLevel = selectedMastery ? getMasteryLevel(selectedMastery) : 'locked';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <IconSymbol name="chevron.left" size={20} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Combo Mastery</Text>
          <View style={{ width: 32 }} />
        </View>

        {/* Stats header */}
        <View style={styles.statsCard}>
          <View style={styles.statsMain}>
            <Text style={styles.statsNumber}>{stats.mastered}</Text>
            <Text style={styles.statsLabel}>/ {stats.total} Mastered</Text>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statChip}>
              <View style={[styles.statDot, { backgroundColor: getMasteryColor('attempted') }]} />
              <Text style={styles.statText}>{stats.attempted} attempted</Text>
            </View>
            <View style={styles.statChip}>
              <View style={[styles.statDot, { backgroundColor: getMasteryColor('practiced') }]} />
              <Text style={styles.statText}>{stats.practiced} practiced</Text>
            </View>
            <View style={styles.statChip}>
              <View style={[styles.statDot, { backgroundColor: getMasteryColor('mastered') }]} />
              <Text style={styles.statText}>{stats.mastered} mastered</Text>
            </View>
          </View>
        </View>

        {/* Combo grid by difficulty */}
        {combosByDifficulty.map(section => (
          <View key={section.label} style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionDot, { backgroundColor: section.color }]} />
              <Text style={styles.sectionTitle}>{section.label}</Text>
              <Text style={styles.sectionCount}>{section.combos.length}</Text>
            </View>
            <View style={styles.comboGrid}>
              {section.combos.map(combo => {
                const mastery = getMastery(combo.id);
                const level = mastery ? getMasteryLevel(mastery) : 'locked';
                const color = getMasteryColor(level);
                const attempts = mastery?.attempts ?? 0;
                const target = level === 'mastered' ? 10 : level === 'practiced' ? 10 : level === 'attempted' ? 5 : 5;

                return (
                  <TouchableOpacity
                    key={combo.id}
                    style={styles.comboItem}
                    activeOpacity={0.7}
                    onPress={() => setSelectedCombo(combo)}
                  >
                    <View style={styles.comboItemTop}>
                      <View style={[styles.masteryDot, { backgroundColor: color }]} />
                      <Text style={styles.comboName} numberOfLines={1}>{combo.name}</Text>
                    </View>
                    <Text style={styles.comboAttempts}>
                      {attempts}/{target}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Detail modal */}
      <Modal
        visible={!!selectedCombo}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedCombo(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedCombo(null)}
        >
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={styles.modalContent}>
              {selectedCombo && (
                <>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>{selectedCombo.name}</Text>
                    <TouchableOpacity onPress={() => setSelectedCombo(null)}>
                      <IconSymbol name="xmark" size={16} color={Colors.textMuted} />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.modalBody}>
                    <View style={styles.modalRow}>
                      <Text style={styles.modalLabel}>Notation</Text>
                      <Text style={styles.modalValue}>{selectedCombo.notation}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text style={styles.modalLabel}>Callout</Text>
                      <Text style={styles.modalValue}>{selectedCombo.callout}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text style={styles.modalLabel}>Difficulty</Text>
                      <Text style={styles.modalValue}>
                        {selectedCombo.difficulty === 1 ? 'Basic' : selectedCombo.difficulty === 2 ? 'Intermediate' : 'Advanced'}
                      </Text>
                    </View>
                    <View style={styles.modalDivider} />
                    <View style={styles.modalRow}>
                      <Text style={styles.modalLabel}>Attempts</Text>
                      <Text style={styles.modalValue}>{selectedMastery?.attempts ?? 0}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text style={styles.modalLabel}>Mastery</Text>
                      <View style={styles.modalMasteryRow}>
                        <View style={[styles.masteryDotLg, { backgroundColor: getMasteryColor(selectedLevel) }]} />
                        <Text style={[styles.modalValue, { color: getMasteryColor(selectedLevel) }]}>
                          {LEVEL_LABELS[selectedLevel]}
                        </Text>
                      </View>
                    </View>
                    {selectedMastery?.lastAttempted && (
                      <View style={styles.modalRow}>
                        <Text style={styles.modalLabel}>Last practiced</Text>
                        <Text style={styles.modalValue}>
                          {new Date(selectedMastery.lastAttempted).toLocaleDateString()}
                        </Text>
                      </View>
                    )}
                  </View>
                </>
              )}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Glass.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  statsCard: {
    backgroundColor: Glass.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Glass.border,
    padding: 16,
    marginBottom: Spacing.lg,
    gap: 12,
  },
  statsMain: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  statsNumber: {
    fontSize: 36,
    fontWeight: '900',
    color: Colors.success,
  },
  statsLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    flex: 1,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  comboGrid: {
    gap: 4,
  },
  comboItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: Glass.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  comboItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  masteryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  comboName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  comboAttempts: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  modalBody: {
    gap: 12,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modalValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  modalDivider: {
    height: 1,
    backgroundColor: Glass.border,
    marginVertical: 4,
  },
  modalMasteryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  masteryDotLg: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
