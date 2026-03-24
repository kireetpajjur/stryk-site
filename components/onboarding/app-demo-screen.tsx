import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Colors, Glass, BorderRadius } from '@/constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const VIDEO_WIDTH = SCREEN_WIDTH - 80;
const VIDEO_HEIGHT = VIDEO_WIDTH * (16 / 9);

const demoVideo = require('@/assets/videos/app-demo.mp4');

interface AppDemoScreenProps {
  active: boolean;
}

export function AppDemoScreen({ active }: AppDemoScreenProps) {
  const player = useVideoPlayer(demoVideo, (p) => {
    p.loop = true;
    p.muted = true;
  });
  const fadeIn = useRef(new Animated.Value(0)).current;
  const captionFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (active) {
      Animated.sequence([
        Animated.timing(fadeIn, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(captionFade, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();

      player.play();
    } else {
      player.pause();
    }
  }, [active]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: fadeIn }]}>
        <View style={styles.videoContainer}>
          <VideoView
            player={player}
            style={styles.video}
            contentFit="cover"
            nativeControls={false}
          />
        </View>
      </Animated.View>

      <Animated.View style={[styles.captionContainer, { opacity: captionFade }]}>
        <Text style={styles.caption}>Upload your training.</Text>
        <Text style={styles.caption}>Get instant AI analysis.</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
  },
  videoContainer: {
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Glass.border,
    backgroundColor: Colors.surface,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  captionContainer: {
    alignItems: 'center',
    marginTop: 24,
  },
  caption: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
});
