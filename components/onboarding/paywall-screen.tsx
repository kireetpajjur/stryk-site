import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing, BorderRadius, Glass } from '@/constants/theme';
import { useSubscription } from '@/hooks/use-subscription';

interface PaywallScreenProps {
  userId?: string;
  onSubscribed: () => void;
}

const VALUE_PROPS = [
  { icon: '🥊', title: 'AI Round Analysis', desc: 'Upload rounds for detailed AI feedback on your technique' },
  { icon: '🎯', title: 'Guided Training', desc: 'Combo drills, tempo rounds, defense work & cardio sessions' },
  { icon: '📊', title: 'Fighter Rating', desc: 'Track your progress with a dynamic skill rating system' },
  { icon: '🍎', title: 'Nutrition Tracking', desc: 'Personalized macro targets and meal logging' },
];

export function PaywallScreen({ userId, onSubscribed }: PaywallScreenProps) {
  const { product, purchase, restore, loading } = useSubscription();
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const priceStr = product?.displayPrice ?? '$9.99';
  // StoreKit 2 shows trial details in the native purchase sheet
  const introOffer = product?.subscriptionInfoIOS?.introductoryOffer;
  const hasFreeTrial = introOffer?.paymentMode === 'free-trial';
  const trialDays = hasFreeTrial ? introOffer?.period?.value : null;

  const handlePurchase = async () => {
    if (!product) {
      Alert.alert('Error', 'Subscription not available. Please try again later.');
      return;
    }

    try {
      setPurchasing(true);
      const subscribed = await purchase();
      if (subscribed) {
        onSubscribed();
      }
    } catch (error: any) {
      if (error?.code !== 'E_USER_CANCELLED') {
        Alert.alert('Purchase Failed', error.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setPurchasing(false);
    }
  };

  const handleRestore = async () => {
    try {
      setRestoring(true);
      const subscribed = await restore();
      if (subscribed) {
        onSubscribed();
      } else {
        Alert.alert('No Subscription Found', 'We couldn\'t find an active subscription for your account.');
      }
    } catch (error: any) {
      Alert.alert('Restore Failed', error.message || 'Something went wrong. Please try again.');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      {/* Gradient hero */}
      <LinearGradient
        colors={[Colors.accent + '30', Colors.accent + '08', 'transparent']}
        style={styles.hero}
      >
        <Text style={styles.heroLabel}>UNLOCK</Text>
        <View style={styles.heroBrand}>
          <Text style={styles.heroStryk}>STRYK</Text>
          <View style={styles.heroProBadge}>
            <Text style={styles.heroProText}>PRO</Text>
          </View>
        </View>
        <Text style={styles.heroTagline}>
          Train smarter. Fight better.
        </Text>
      </LinearGradient>

      {/* Value props */}
      <View style={styles.propsContainer}>
        {VALUE_PROPS.map((prop) => (
          <View key={prop.title} style={styles.propRow}>
            <View style={styles.propIconContainer}>
              <Text style={styles.propIcon}>{prop.icon}</Text>
            </View>
            <View style={styles.propText}>
              <Text style={styles.propTitle}>{prop.title}</Text>
              <Text style={styles.propDesc}>{prop.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Pricing card */}
      <View style={styles.pricingCard}>
        <View style={styles.pricingHeader}>
          <Text style={styles.pricingTitle}>Monthly</Text>
          <View style={styles.pricingRight}>
            <Text style={styles.pricingAmount}>{priceStr}</Text>
            <Text style={styles.pricingPeriod}>/month</Text>
          </View>
        </View>
        <View style={styles.pricingDivider} />
        <Text style={styles.trialText}>
          {trialDays
            ? `Start your ${trialDays}-day free trial. Then ${priceStr}/month. Cancel anytime.`
            : `${priceStr}/month. Cancel anytime.`}
        </Text>
      </View>

      {/* CTA */}
      <TouchableOpacity
        style={[styles.ctaButton, (purchasing || loading) && styles.ctaButtonDisabled]}
        onPress={handlePurchase}
        disabled={purchasing || loading}
        activeOpacity={0.8}
      >
        {purchasing ? (
          <ActivityIndicator color={Colors.text} />
        ) : (
          <Text style={styles.ctaButtonText}>
            {trialDays ? 'Start Free Trial' : 'Subscribe Now'}
          </Text>
        )}
      </TouchableOpacity>

      {/* Restore */}
      <TouchableOpacity
        style={styles.restoreButton}
        onPress={handleRestore}
        disabled={restoring}
        activeOpacity={0.7}
      >
        {restoring ? (
          <ActivityIndicator size="small" color={Colors.textMuted} />
        ) : (
          <Text style={styles.restoreText}>Restore Purchases</Text>
        )}
      </TouchableOpacity>

      {/* Legal */}
      <View style={styles.legalContainer}>
        <Text style={styles.legalText}>
          Payment will be charged to your Apple ID account at confirmation of purchase.
          Subscription automatically renews unless cancelled at least 24 hours before the end of the current period.
        </Text>
        <View style={styles.legalLinks}>
          <TouchableOpacity onPress={() => Linking.openURL('https://stryk.app/terms')}>
            <Text style={styles.legalLink}>Terms of Use</Text>
          </TouchableOpacity>
          <Text style={styles.legalDot}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL('https://stryk.app/privacy')}>
            <Text style={styles.legalLink}>Privacy Policy</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginHorizontal: -Spacing.lg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: Spacing.xl,
  },

  // ─── Hero ────────────────────────────────────────────────────────
  hero: {
    alignItems: 'center',
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 4,
    marginBottom: Spacing.sm,
  },
  heroBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: Spacing.md,
  },
  heroStryk: {
    fontSize: 38,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: 8,
  },
  heroProBadge: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
  },
  heroProText: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: 3,
  },
  heroTagline: {
    fontSize: 16,
    color: Colors.textSecondary,
    fontWeight: '500',
  },

  // ─── Value props ────────────────────────────────────────────────
  propsContainer: {
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  propRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  propIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Glass.bgLight,
    borderWidth: 1,
    borderColor: Glass.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  propIcon: {
    fontSize: 22,
  },
  propText: {
    flex: 1,
  },
  propTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  propDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },

  // ─── Pricing ────────────────────────────────────────────────────
  pricingCard: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Glass.bg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: Colors.accent + '40',
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  pricingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pricingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  pricingRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  pricingAmount: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.text,
  },
  pricingPeriod: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  pricingDivider: {
    height: 1,
    backgroundColor: Glass.border,
    marginVertical: Spacing.md,
  },
  trialText: {
    fontSize: 14,
    color: Colors.success,
    fontWeight: '600',
    lineHeight: 20,
  },

  // ─── CTA ────────────────────────────────────────────────────────
  ctaButton: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.xl,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  ctaButtonDisabled: {
    opacity: 0.6,
  },
  ctaButtonText: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },

  // ─── Restore ────────────────────────────────────────────────────
  restoreButton: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  restoreText: {
    fontSize: 14,
    color: Colors.textMuted,
    fontWeight: '500',
  },

  // ─── Legal ──────────────────────────────────────────────────────
  legalContainer: {
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  legalText: {
    fontSize: 10,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 14,
    marginBottom: 6,
  },
  legalLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legalLink: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  legalDot: {
    fontSize: 11,
    color: Colors.textMuted,
  },
});
