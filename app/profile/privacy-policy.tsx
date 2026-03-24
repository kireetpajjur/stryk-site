import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { IconSymbol } from '@/components/ui/icon-symbol';

const SUPPORT_EMAIL = 'krpajjur@gmail.com';
const EFFECTIVE_DATE = 'March 1, 2026';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={styles.bulletRow}>
      <View style={styles.bullet} />
      <Text style={styles.bodyText}>{text}</Text>
    </View>
  );
}

export default function PrivacyPolicyScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy Policy</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.effective}>Effective Date: {EFFECTIVE_DATE}</Text>
        <Text style={styles.bodyText}>
          Stryk ("we", "our", "us") is committed to protecting your privacy. This Privacy Policy
          explains how we collect, use, and safeguard your information when you use our mobile
          application.
        </Text>

        <Section title="1. Information We Collect">
          <Text style={styles.subheading}>Account Information</Text>
          <Bullet text="Email address and password (for authentication)" />
          <Bullet text="Display name (optional)" />

          <Text style={styles.subheading}>Body & Health Data</Text>
          <Bullet text="Weight, height, age, and gender (for nutrition calculations)" />
          <Bullet text="Nutrition goal and activity level" />
          <Bullet text="Daily meal logs (food name, calories, macronutrients)" />

          <Text style={styles.subheading}>Training & Fitness Data</Text>
          <Bullet text="Video recordings of boxing training sessions" />
          <Bullet text="Training session history (mode, duration, scores)" />
          <Bullet text="AI-generated analysis results (punch counts, accuracy, combos, conditioning metrics)" />
          <Bullet text="Fighter rating and skills breakdown" />

          <Text style={styles.subheading}>Boxing Experience Profile</Text>
          <Bullet text="Experience level, training style, stance, frequency, and goals (collected during onboarding)" />
        </Section>

        <Section title="2. How We Use Your Information">
          <Bullet text="Provide and improve the Stryk training experience" />
          <Bullet text="Analyze your boxing technique via AI-powered video analysis" />
          <Bullet text="Calculate personalized nutrition targets" />
          <Bullet text="Track your training progress and fighter rating over time" />
          <Bullet text="Generate personalized coaching recommendations" />
        </Section>

        <Section title="3. Third-Party Services">
          <Text style={styles.bodyText}>
            We use the following third-party services to operate Stryk:
          </Text>

          <Text style={styles.subheading}>Supabase (Database & Storage)</Text>
          <Text style={styles.bodyText}>
            Your account data, training history, and uploaded videos are stored securely on Supabase
            infrastructure. All data is protected by row-level security policies ensuring only you
            can access your own data.
          </Text>

          <Text style={styles.subheading}>Google Gemini (AI Video Analysis)</Text>
          <Text style={styles.bodyText}>
            When you upload a boxing video for analysis, the video is sent to Google's Gemini AI
            service for processing. The AI extracts technical boxing metrics (punch counts, accuracy,
            combos, conditioning data) and returns a structured analysis. Google processes this data
            according to their API terms of service. We do not use your videos for advertising or
            marketing purposes.
          </Text>

          <Text style={styles.subheading}>USDA FoodData Central</Text>
          <Text style={styles.bodyText}>
            When logging meals, we query the USDA food database to retrieve nutritional information.
            No personal data is sent to this service.
          </Text>
        </Section>

        <Section title="4. Data Storage & Security">
          <Bullet text="All data is stored on secure, encrypted servers" />
          <Bullet text="Videos are stored privately — only you can access your uploads" />
          <Bullet text="Row-level security ensures users can only access their own data" />
          <Bullet text="Authentication uses industry-standard PKCE flow with token rotation" />
          <Bullet text="We do not sell your personal information to third parties" />
        </Section>

        <Section title="5. Data Retention & Deletion">
          <Text style={styles.bodyText}>
            Your data is retained as long as your account is active. You can delete your account at
            any time from Profile Settings, which will permanently remove all your data including:
          </Text>
          <Bullet text="Your profile and account information" />
          <Bullet text="All training sessions and round analyses" />
          <Bullet text="All uploaded videos" />
          <Bullet text="Nutrition profile and meal logs" />
          <Text style={styles.bodyText}>
            Account deletion is irreversible. All data is permanently removed from our servers.
          </Text>
        </Section>

        <Section title="6. Children's Privacy">
          <Text style={styles.bodyText}>
            Stryk is not intended for children under 13. We do not knowingly collect personal
            information from children under 13. If you believe a child under 13 has provided us
            with personal information, please contact us and we will delete it.
          </Text>
        </Section>

        <Section title="7. Your Rights">
          <Bullet text="Access your personal data through the app" />
          <Bullet text="Update your information in Profile Settings" />
          <Bullet text="Delete your account and all associated data" />
          <Bullet text="Contact us with questions about your data" />
        </Section>

        <Section title="8. Changes to This Policy">
          <Text style={styles.bodyText}>
            We may update this Privacy Policy from time to time. We will notify you of any changes
            by posting the new policy in the app. Your continued use of the app after changes
            constitutes acceptance of the updated policy.
          </Text>
        </Section>

        <Section title="9. Contact Us">
          <Text style={styles.bodyText}>
            If you have questions about this Privacy Policy or your data, contact us at:
          </Text>
          <TouchableOpacity
            onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
            activeOpacity={0.7}
          >
            <Text style={styles.emailLink}>{SUPPORT_EMAIL}</Text>
          </TouchableOpacity>
        </Section>

        <View style={{ height: 40 }} />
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
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  effective: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  section: {
    marginTop: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  subheading: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 12,
    marginBottom: 6,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 6,
    paddingLeft: 4,
  },
  bullet: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.textMuted,
    marginTop: 8,
  },
  emailLink: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.accent,
    marginTop: 8,
  },
});
