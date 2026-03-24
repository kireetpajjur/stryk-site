import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';

const AI_CONSENT_KEY = 'stryk_ai_analysis_consent';

export function useAIConsent() {
  const [consented, setConsented] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(AI_CONSENT_KEY).then((value) => {
      setConsented(value === 'true');
    });
  }, []);

  const grantConsent = useCallback(async () => {
    await AsyncStorage.setItem(AI_CONSENT_KEY, 'true');
    setConsented(true);
  }, []);

  return { consented, grantConsent };
}

interface AIConsentModalProps {
  visible: boolean;
  onAccept: () => void;
  onCancel: () => void;
}

export function AIConsentModal({ visible, onAccept, onCancel }: AIConsentModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Icon */}
            <View style={styles.iconContainer}>
              <View style={styles.iconBg}>
                <IconSymbol name="eye.fill" size={28} color={Colors.accent} />
              </View>
            </View>

            <Text style={styles.title}>AI Video Analysis</Text>
            <Text style={styles.subtitle}>
              Before your first upload, please review how we analyze your videos.
            </Text>

            {/* Info items */}
            <View style={styles.infoSection}>
              <InfoItem
                icon="icloud.and.arrow.up.fill"
                text="Your video is uploaded to our secure servers and sent to Google's Gemini AI for analysis."
              />
              <InfoItem
                icon="chart.bar.fill"
                text="The AI extracts boxing metrics: punch counts, accuracy, combos, conditioning, defense, and footwork data."
              />
              <InfoItem
                icon="lock.fill"
                text="Your videos are stored privately. Only you can access your uploads and analysis results."
              />
              <InfoItem
                icon="xmark.shield.fill"
                text="Videos are not used for advertising, marketing, or shared with any other third parties."
              />
            </View>

            <Text style={styles.policyNote}>
              By continuing, you agree to the processing of your video data as described above
              and in our Privacy Policy.
            </Text>
          </ScrollView>

          {/* Buttons */}
          <View style={styles.buttons}>
            <TouchableOpacity style={styles.acceptButton} onPress={onAccept} activeOpacity={0.8}>
              <Text style={styles.acceptButtonText}>I Understand, Continue</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={onCancel} activeOpacity={0.7}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function InfoItem({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.infoItem}>
      <View style={styles.infoIcon}>
        <IconSymbol name={icon as any} size={16} color={Colors.textSecondary} />
      </View>
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxHeight: '85%',
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: Glass.border,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconBg: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,59,48,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  infoSection: {
    gap: 14,
    marginBottom: 20,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textSecondary,
  },
  policyNote: {
    fontSize: 12,
    lineHeight: 18,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: 20,
  },
  buttons: {
    gap: 10,
  },
  acceptButton: {
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  acceptButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
