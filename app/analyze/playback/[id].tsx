import { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Colors, Spacing, Glass } from '@/constants/theme';
import { useRound } from '@/hooks/use-rounds';
import { useVideoPlayback } from '@/hooks/use-video-playback';
import { getRatingTier } from '@/lib/rating';
import { IconSymbol } from '@/components/ui/icon-symbol';

export default function PlaybackScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { round, loading: roundLoading } = useRound(id);
  const { videoUrl, loading: videoLoading, error, loadVideo } = useVideoPlayback();

  const player = useVideoPlayer(videoUrl ?? null, (p) => {
    p.loop = false;
  });

  useEffect(() => {
    if (round?.video_path) {
      loadVideo(round.video_path);
    }
  }, [round?.video_path, loadVideo]);

  const tier = round?.rating ? getRatingTier(round.rating) : null;
  const isLoading = roundLoading || videoLoading;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={20} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Watch Round</Text>
        <View style={styles.backButton} />
      </View>

      {/* Video player */}
      <View style={styles.playerContainer}>
        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={Colors.accent} />
            <Text style={styles.loadingText}>Loading video...</Text>
          </View>
        )}

        {error && (
          <View style={styles.errorContainer}>
            <IconSymbol name="exclamationmark.triangle.fill" size={32} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            {round?.video_path && (
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => loadVideo(round.video_path!)}
                activeOpacity={0.7}
              >
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {videoUrl && !isLoading && (
          <VideoView
            player={player}
            style={styles.video}
            contentFit="contain"
            nativeControls
          />
        )}
      </View>

      {/* Stats overlay HUD */}
      {round?.analysis && tier && (
        <View style={styles.hudContainer}>
          <View style={styles.hudRow}>
            <View style={styles.hudItem}>
              <Text style={[styles.hudValue, { color: tier.color }]}>{round.rating}</Text>
              <Text style={styles.hudLabel}>Rating</Text>
            </View>
            <View style={styles.hudDivider} />
            <View style={styles.hudItem}>
              <Text style={styles.hudValue}>{round.analysis.punch_count}</Text>
              <Text style={styles.hudLabel}>Punches</Text>
            </View>
            <View style={styles.hudDivider} />
            <View style={styles.hudItem}>
              <Text style={styles.hudValue}>{round.analysis.punches_per_minute}</Text>
              <Text style={styles.hudLabel}>PPM</Text>
            </View>
            <View style={styles.hudDivider} />
            <View style={styles.hudItem}>
              <Text style={styles.hudValue}>{round.analysis.accuracy_pct}%</Text>
              <Text style={styles.hudLabel}>Accuracy</Text>
            </View>
          </View>
        </View>
      )}

      {!round?.video_path && !isLoading && (
        <View style={styles.noVideoContainer}>
          <IconSymbol name="video.slash.fill" size={32} color={Colors.textMuted} />
          <Text style={styles.noVideoText}>No video available for this round</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  playerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  errorContainer: {
    alignItems: 'center',
    gap: 12,
    padding: 32,
  },
  errorText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 4,
  },
  retryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  hudContainer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  hudRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    paddingVertical: 12,
  },
  hudItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  hudValue: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  hudLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: Colors.textMuted,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  hudDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignSelf: 'center',
  },
  noVideoContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  noVideoText: {
    fontSize: 14,
    color: Colors.textMuted,
  },
});
