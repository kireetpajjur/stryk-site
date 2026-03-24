import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';

interface FlameIconProps {
  size?: number;
  color?: string;
}

export function FlameIcon({ size = 24, color }: FlameIconProps) {
  // When color is provided, render a solid monochrome flame (for tab bar, etc.)
  if (color) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 2C12 2 7.5 8 7.5 12.5C7.5 14 8 15.5 9 17C6.5 15 5 12.5 5 10C5 10 3 13 3 16C3 19.87 6.13 23 10 23H14C17.87 23 21 19.87 21 16C21 13 19 10 19 10C19 12.5 17.5 15 15 17C16 15.5 16.5 14 16.5 12.5C16.5 8 12 2 12 2Z"
          fill={color}
        />
        <Path
          d="M12 10C12 10 9.5 13.5 9.5 16C9.5 17.93 10.57 19.5 12 19.5C13.43 19.5 14.5 17.93 14.5 16C14.5 13.5 12 10 12 10Z"
          fill={color}
          opacity={0.5}
        />
      </Svg>
    );
  }

  // Default: gradient flame
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Defs>
        <LinearGradient id="flameOuter" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#CC1100" />
          <Stop offset="0.35" stopColor="#E63600" />
          <Stop offset="0.65" stopColor="#FF6B00" />
          <Stop offset="1" stopColor="#FF9500" />
        </LinearGradient>
        <LinearGradient id="flameInner" x1="12" y1="10" x2="12" y2="22" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FF9500" />
          <Stop offset="0.5" stopColor="#FFCC00" />
          <Stop offset="1" stopColor="#FFFDE0" />
        </LinearGradient>
      </Defs>
      <Path
        d="M12 2C12 2 7.5 8 7.5 12.5C7.5 14 8 15.5 9 17C6.5 15 5 12.5 5 10C5 10 3 13 3 16C3 19.87 6.13 23 10 23H14C17.87 23 21 19.87 21 16C21 13 19 10 19 10C19 12.5 17.5 15 15 17C16 15.5 16.5 14 16.5 12.5C16.5 8 12 2 12 2Z"
        fill="url(#flameOuter)"
      />
      <Path
        d="M12 10C12 10 9.5 13.5 9.5 16C9.5 17.93 10.57 19.5 12 19.5C13.43 19.5 14.5 17.93 14.5 16C14.5 13.5 12 10 12 10Z"
        fill="url(#flameInner)"
      />
    </Svg>
  );
}
