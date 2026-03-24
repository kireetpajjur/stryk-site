// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { SymbolWeight, SymbolViewProps } from 'expo-symbols';
import { ComponentProps } from 'react';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

type IconMapping = Record<SymbolViewProps['name'], ComponentProps<typeof MaterialIcons>['name']>;
type IconSymbolName = keyof typeof MAPPING;

const MAPPING = {
  'house.fill': 'home',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.right': 'chevron-right',
  'chart.bar.fill': 'bar-chart',
  'figure.boxing': 'sports-mma',
  'person.fill': 'person',
  'camera.fill': 'camera',
  'play.fill': 'play-arrow',
  'stop.fill': 'stop',
  'arrow.up.circle.fill': 'upload',
  'xmark': 'close',
  'checkmark.circle.fill': 'check-circle',
  'exclamationmark.triangle.fill': 'warning',
  'clock.fill': 'access-time',
  'flame.fill': 'whatshot',
  'bolt.fill': 'bolt',
  'shield.fill': 'shield',
  'star.fill': 'star',
  'trophy.fill': 'emoji-events',
  'photo.on.rectangle': 'photo-library',
  'lightbulb.fill': 'lightbulb',
  'figure.run': 'directions-run',
  'calendar': 'calendar-today',
  'timer': 'timer',
  'chevron.left': 'chevron-left',
  'chevron.down': 'expand-more',
  'arrow.right': 'arrow-forward',
  'plus': 'add',
  'plus.circle.fill': 'add-circle',
  'brain': 'psychology',
  'rectangle.portrait.and.arrow.right': 'logout',
  'bicycle': 'pedal-bike',
  'leaf.fill': 'eco',
  'fork.knife': 'restaurant',
  'magnifyingglass': 'search',
  'info.circle': 'info-outline',
  'hand.raised.fill': 'front-hand',
  'lock.fill': 'lock',
  'circle.fill': 'circle',
  'crown.fill': 'auto-awesome',
  'heart.fill': 'favorite',
  'checkmark.circle': 'check-circle-outline',
  'exclamationmark.triangle': 'warning-amber',
  'icloud.and.arrow.up': 'cloud-upload',
  'arrow.clockwise': 'refresh',
} as IconMapping;

export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
