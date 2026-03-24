import React from 'react';
import Svg, { Path, Defs, LinearGradient, Stop, G, Circle, Rect } from 'react-native-svg';

interface RankBadgeIconProps {
  tier: string;
  color: string;
  size?: number;
  unlocked?: boolean;
}

type BadgeProps = { color: string; unlocked: boolean; scale: number };

// ─── Shared Shield Shapes (viewBox 60x68) ────────────────────
const SHIELD = 'M30 6 L52 16 L52 40 Q52 56 30 62 Q8 56 8 40 L8 16 Z';
const SHIELD_INNER = 'M30 10 L48 19 L48 38 Q48 53 30 58 Q12 53 12 38 L12 19 Z';

// ─── Boxing Glove (centered ~30,34) ──────────────────────────
const GLOVE = 'M22 28 C20 24 24 20 30 20 C36 20 40 24 38 28 L38 36 C38 40 35 43 30 43 C25 43 22 40 22 36 Z';
const GLOVE_THUMB = 'M22 30 C19 29 17 27 18 25 C19 24 22 25 22 27 Z';
const GLOVE_CUFF = 'M25 43 L35 43 L35 48 C35 49 33 50 30 50 C27 50 25 49 25 48 Z';
const GLOVE_CUFF_LINE = 'M25 46 L35 46';
const GLOVE_KNUCKLE = 'M24 23 Q27 21 30 21 Q33 21 36 23';
const GLOVE_SHINE = 'M25 25 C24 25 23 27 23 30 C23 32 24 33 26 32 C27 30 27 27 26 25 Z';

// ─── Boxing Glove shifted down for crowned badges (~30,38) ───
const GLOVE_LO = 'M22 32 C20 28 24 24 30 24 C36 24 40 28 38 32 L38 40 C38 44 35 47 30 47 C25 47 22 44 22 40 Z';
const GLOVE_THUMB_LO = 'M22 34 C19 33 17 31 18 29 C19 28 22 29 22 31 Z';
const GLOVE_CUFF_LO = 'M25 47 L35 47 L35 52 C35 53 33 54 30 54 C27 54 25 53 25 52 Z';
const GLOVE_CUFF_LINE_LO = 'M25 50 L35 50';
const GLOVE_KNUCKLE_LO = 'M24 27 Q27 25 30 25 Q33 25 36 27';
const GLOVE_SHINE_LO = 'M25 29 C24 29 23 31 23 34 C23 36 24 37 26 36 C27 34 27 31 26 29 Z';

// ─── Star helper ─────────────────────────────────────────────
function starPath(cx: number, cy: number, r: number): string {
  const inner = r * 0.42;
  let d = '';
  for (let i = 0; i < 5; i++) {
    const a1 = (i * 72 - 90) * (Math.PI / 180);
    const a2 = (i * 72 + 36 - 90) * (Math.PI / 180);
    d += `${i === 0 ? 'M' : 'L'}${(cx + r * Math.cos(a1)).toFixed(1)} ${(cy + r * Math.sin(a1)).toFixed(1)} `;
    d += `L${(cx + inner * Math.cos(a2)).toFixed(1)} ${(cy + inner * Math.sin(a2)).toFixed(1)} `;
  }
  return d + 'Z';
}

// ─── Crown Paths ─────────────────────────────────────────────
const CROWN = 'M22 16 L24 8 L27 13 L30 6 L33 13 L36 8 L38 16 Z';
const CROWN_BASE = 'M22 16 L38 16 L38 19 L22 19 Z';
const CROWN_GRAND = 'M20 17 L23 7 L26 13 L30 4 L34 13 L37 7 L40 17 Z';
const CROWN_GRAND_BASE = 'M20 17 L40 17 L40 20 L20 20 Z';

// ─── Laurel Leaves ───────────────────────────────────────────
const LAUREL_L = 'M13 22 C10 26 9 31 10 36 M11 24 C9 28 8 32 9 35 M15 21 C12 25 11 30 12 34';
const LAUREL_R = 'M47 22 C50 26 51 31 50 36 M49 24 C51 28 52 32 51 35 M45 21 C48 25 49 30 48 34';


// ═════════════════════════════════════════════════════════════
// NOVICE — Clean shield, simple glove, no decoration
// ═════════════════════════════════════════════════════════════
function NoviceBadge({ color, unlocked, scale }: BadgeProps) {
  const c = unlocked ? color : '#3A3A44';
  const op = unlocked ? 1 : 0.35;
  return (
    <Svg width={52 * scale} height={56 * scale} viewBox="0 0 60 68">
      <Defs>
        <LinearGradient id="novS" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c} stopOpacity={0.12} />
          <Stop offset="1" stopColor={c} stopOpacity={0.03} />
        </LinearGradient>
        <LinearGradient id="novG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={unlocked ? '#EF5350' : '#666'} />
          <Stop offset="1" stopColor={unlocked ? '#C62828' : '#444'} />
        </LinearGradient>
      </Defs>
      <G opacity={op}>
        <Path d={SHIELD} fill="url(#novS)" />
        <Path d={SHIELD} fill="none" stroke={c} strokeWidth={1.5} strokeOpacity={0.4} />

        <Path d={GLOVE} fill="url(#novG)" />
        <Path d={GLOVE_KNUCKLE} fill="none" stroke={unlocked ? '#FF8A80' : '#777'} strokeWidth={0.6} strokeOpacity={0.4} />
        <Path d={GLOVE_SHINE} fill={unlocked ? '#FF8A80' : '#666'} opacity={0.18} />
        <Path d={GLOVE_CUFF} fill={unlocked ? '#AD1457' : '#444'} />
        <Path d={GLOVE_CUFF_LINE} fill="none" stroke={unlocked ? '#FF8A80' : '#555'} strokeWidth={0.5} strokeOpacity={0.3} />
      </G>
    </Svg>
  );
}


// ═════════════════════════════════════════════════════════════
// AMATEUR — Thicker border, gradient glove, 1 star, ribbons
// ═════════════════════════════════════════════════════════════
function AmateurBadge({ color, unlocked, scale }: BadgeProps) {
  const c = unlocked ? color : '#3A3A44';
  const op = unlocked ? 1 : 0.35;
  return (
    <Svg width={52 * scale} height={56 * scale} viewBox="0 0 60 68">
      <Defs>
        <LinearGradient id="amaS" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c} stopOpacity={0.15} />
          <Stop offset="1" stopColor={c} stopOpacity={0.04} />
        </LinearGradient>
        <LinearGradient id="amaG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={unlocked ? '#EF5350' : '#666'} />
          <Stop offset="1" stopColor={unlocked ? '#C62828' : '#444'} />
        </LinearGradient>
      </Defs>
      <G opacity={op}>
        {/* Shield */}
        <Path d={SHIELD} fill="url(#amaS)" />
        <Path d={SHIELD} fill="none" stroke={c} strokeWidth={2} strokeOpacity={0.5} />
        <Path d={SHIELD_INNER} fill="none" stroke={c} strokeWidth={0.5} strokeOpacity={0.12} />

        {/* Star */}
        <Path d={starPath(30, 11, 4.5)} fill={unlocked ? '#FFD54F' : '#555'} />

        {/* Ribbon tails */}
        <Path d="M10 48 L2 56 L14 52 Z" fill={c} opacity={0.3} />
        <Path d="M50 48 L58 56 L46 52 Z" fill={c} opacity={0.3} />

        {/* Glove */}
        <Path d={GLOVE} fill="url(#amaG)" />
        <Path d={GLOVE_KNUCKLE} fill="none" stroke={unlocked ? '#FF8A80' : '#777'} strokeWidth={0.6} strokeOpacity={0.4} />
        <Path d={GLOVE_SHINE} fill={unlocked ? '#FF8A80' : '#666'} opacity={0.2} />
        <Path d={GLOVE_CUFF} fill={unlocked ? '#AD1457' : '#444'} />
        <Path d={GLOVE_CUFF_LINE} fill="none" stroke={unlocked ? '#FF8A80' : '#555'} strokeWidth={0.5} strokeOpacity={0.3} />
      </G>
    </Svg>
  );
}


// ═════════════════════════════════════════════════════════════
// CONTENDER — Double border, 2 stars, wing accents
// ═════════════════════════════════════════════════════════════
function ContenderBadge({ color, unlocked, scale }: BadgeProps) {
  const c = unlocked ? color : '#3A3A44';
  const op = unlocked ? 1 : 0.35;
  return (
    <Svg width={52 * scale} height={56 * scale} viewBox="0 0 60 68">
      <Defs>
        <LinearGradient id="conS" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c} stopOpacity={0.18} />
          <Stop offset="1" stopColor={c} stopOpacity={0.05} />
        </LinearGradient>
        <LinearGradient id="conG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={unlocked ? '#FF5252' : '#666'} />
          <Stop offset="1" stopColor={unlocked ? '#B71C1C' : '#444'} />
        </LinearGradient>
      </Defs>
      <G opacity={op}>
        {/* Shield */}
        <Path d={SHIELD} fill="url(#conS)" />
        <Path d={SHIELD} fill="none" stroke={c} strokeWidth={2.2} strokeOpacity={0.55} />
        <Path d={SHIELD_INNER} fill="none" stroke={c} strokeWidth={0.6} strokeOpacity={0.15} />

        {/* Two stars */}
        <Path d={starPath(23, 11, 3.5)} fill={unlocked ? '#FFD54F' : '#555'} />
        <Path d={starPath(37, 11, 3.5)} fill={unlocked ? '#FFD54F' : '#555'} />

        {/* Wing accents */}
        <Path d="M8 24 C4 28 3 34 5 40" fill="none" stroke={c} strokeWidth={1.2} strokeOpacity={0.25} />
        <Path d="M52 24 C56 28 57 34 55 40" fill="none" stroke={c} strokeWidth={1.2} strokeOpacity={0.25} />

        {/* Ribbon tails */}
        <Path d="M10 48 L2 56 L14 52 Z" fill={c} opacity={0.35} />
        <Path d="M50 48 L58 56 L46 52 Z" fill={c} opacity={0.35} />

        {/* Glove */}
        <Path d={GLOVE} fill="url(#conG)" />
        <Path d={GLOVE_KNUCKLE} fill="none" stroke={unlocked ? '#FF8A80' : '#777'} strokeWidth={0.7} strokeOpacity={0.45} />
        <Path d={GLOVE_SHINE} fill={unlocked ? '#FF8A80' : '#666'} opacity={0.22} />
        <Path d={GLOVE_CUFF} fill={unlocked ? '#AD1457' : '#444'} />
        <Path d={GLOVE_CUFF_LINE} fill="none" stroke={unlocked ? '#FF8A80' : '#555'} strokeWidth={0.5} strokeOpacity={0.35} />
      </G>
    </Svg>
  );
}


// ═════════════════════════════════════════════════════════════
// FIGHTER — Crown, thick border with glow, 3 stars below crown
// ═════════════════════════════════════════════════════════════
function FighterBadge({ color, unlocked, scale }: BadgeProps) {
  const c = unlocked ? color : '#3A3A44';
  const op = unlocked ? 1 : 0.35;
  return (
    <Svg width={52 * scale} height={56 * scale} viewBox="0 0 60 68">
      <Defs>
        <LinearGradient id="figS" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c} stopOpacity={0.2} />
          <Stop offset="1" stopColor={c} stopOpacity={0.06} />
        </LinearGradient>
        <LinearGradient id="figG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={unlocked ? '#FF5252' : '#666'} />
          <Stop offset="1" stopColor={unlocked ? '#B71C1C' : '#444'} />
        </LinearGradient>
        <LinearGradient id="figCr" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={unlocked ? '#FFD54F' : '#666'} />
          <Stop offset="1" stopColor={unlocked ? '#FF8F00' : '#555'} />
        </LinearGradient>
      </Defs>
      <G opacity={op}>
        {/* Shield */}
        <Path d={SHIELD} fill="url(#figS)" />
        <Path d={SHIELD} fill="none" stroke={c} strokeWidth={2.5} strokeOpacity={0.6} />
        <Path d={SHIELD_INNER} fill="none" stroke={c} strokeWidth={0.7} strokeOpacity={0.18} />

        {/* Crown */}
        <Path d={CROWN} fill="url(#figCr)" />
        <Rect x={22} y={16} width={16} height={3} rx={1} fill={unlocked ? '#FFB300' : '#555'} />

        {/* Wing accents */}
        <Path d="M8 26 C3 31 2 38 5 44" fill="none" stroke={c} strokeWidth={1.4} strokeOpacity={0.3} />
        <Path d="M6 28 C2 33 1 38 3 42" fill="none" stroke={c} strokeWidth={0.8} strokeOpacity={0.15} />
        <Path d="M52 26 C57 31 58 38 55 44" fill="none" stroke={c} strokeWidth={1.4} strokeOpacity={0.3} />
        <Path d="M54 28 C58 33 59 38 57 42" fill="none" stroke={c} strokeWidth={0.8} strokeOpacity={0.15} />

        {/* Ribbon tails */}
        <Path d="M10 48 L1 57 L14 52 Z" fill={c} opacity={0.4} />
        <Path d="M50 48 L59 57 L46 52 Z" fill={c} opacity={0.4} />

        {/* Glove (lowered for crown) */}
        <Path d={GLOVE_LO} fill="url(#figG)" />
        <Path d={GLOVE_KNUCKLE_LO} fill="none" stroke={unlocked ? '#FF8A80' : '#777'} strokeWidth={0.7} strokeOpacity={0.45} />
        <Path d={GLOVE_SHINE_LO} fill={unlocked ? '#FF8A80' : '#666'} opacity={0.22} />
        <Path d={GLOVE_CUFF_LO} fill={unlocked ? '#AD1457' : '#444'} />
        <Path d={GLOVE_CUFF_LINE_LO} fill="none" stroke={unlocked ? '#FF8A80' : '#555'} strokeWidth={0.5} strokeOpacity={0.35} />
      </G>
    </Svg>
  );
}


// ═════════════════════════════════════════════════════════════
// ELITE — Crown with gem, laurels, premium border, gold accents
// ═════════════════════════════════════════════════════════════
function EliteBadge({ color, unlocked, scale }: BadgeProps) {
  const c = unlocked ? color : '#3A3A44';
  const op = unlocked ? 1 : 0.35;
  return (
    <Svg width={52 * scale} height={56 * scale} viewBox="0 0 60 68">
      <Defs>
        <LinearGradient id="eliS" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c} stopOpacity={0.25} />
          <Stop offset="1" stopColor={c} stopOpacity={0.08} />
        </LinearGradient>
        <LinearGradient id="eliG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={unlocked ? '#FF5252' : '#666'} />
          <Stop offset="1" stopColor={unlocked ? '#B71C1C' : '#444'} />
        </LinearGradient>
        <LinearGradient id="eliCr" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={unlocked ? '#FFD54F' : '#666'} />
          <Stop offset="1" stopColor={unlocked ? '#FF8F00' : '#555'} />
        </LinearGradient>
      </Defs>
      <G opacity={op}>
        {/* Shield with double glow border */}
        <Path d={SHIELD} fill="url(#eliS)" />
        <Path d={SHIELD} fill="none" stroke={c} strokeWidth={2.8} strokeOpacity={0.65} />
        <Path d={SHIELD_INNER} fill="none" stroke={c} strokeWidth={0.8} strokeOpacity={0.2} />

        {/* Crown with center gem */}
        <Path d={CROWN} fill="url(#eliCr)" />
        <Rect x={22} y={16} width={16} height={3} rx={1} fill={unlocked ? '#FFB300' : '#555'} />
        <Circle cx={30} cy={9} r={2} fill={unlocked ? '#4FC3F7' : '#666'} />
        <Circle cx={30} cy={9} r={0.8} fill={unlocked ? '#E1F5FE' : '#888'} opacity={0.7} />

        {/* Laurel accents */}
        <Path d={LAUREL_L} fill="none" stroke={unlocked ? '#FFD54F' : '#555'} strokeWidth={1} strokeOpacity={0.5} strokeLinecap="round" />
        <Path d={LAUREL_R} fill="none" stroke={unlocked ? '#FFD54F' : '#555'} strokeWidth={1} strokeOpacity={0.5} strokeLinecap="round" />

        {/* Side gems */}
        <Circle cx={11} cy={28} r={1.8} fill={unlocked ? '#4FC3F7' : '#555'} opacity={0.7} />
        <Circle cx={49} cy={28} r={1.8} fill={unlocked ? '#4FC3F7' : '#555'} opacity={0.7} />

        {/* Ribbon tails */}
        <Path d="M10 48 L0 58 L14 53 Z" fill={c} opacity={0.45} />
        <Path d="M50 48 L60 58 L46 53 Z" fill={c} opacity={0.45} />

        {/* Glove (lowered) */}
        <Path d={GLOVE_LO} fill="url(#eliG)" />
        <Path d={GLOVE_KNUCKLE_LO} fill="none" stroke={unlocked ? '#FF8A80' : '#777'} strokeWidth={0.7} strokeOpacity={0.5} />
        <Path d={GLOVE_SHINE_LO} fill={unlocked ? '#FF8A80' : '#666'} opacity={0.25} />
        <Path d={GLOVE_CUFF_LO} fill={unlocked ? '#AD1457' : '#444'} />
        <Path d={GLOVE_CUFF_LINE_LO} fill="none" stroke={unlocked ? '#FF8A80' : '#555'} strokeWidth={0.5} strokeOpacity={0.4} />
      </G>
    </Svg>
  );
}


// ═════════════════════════════════════════════════════════════
// CHAMPION — Grand crown, full laurels, multi-layer border, gems
// ═════════════════════════════════════════════════════════════
function ChampionBadge({ color, unlocked, scale }: BadgeProps) {
  const c = unlocked ? color : '#3A3A44';
  const op = unlocked ? 1 : 0.35;
  return (
    <Svg width={52 * scale} height={56 * scale} viewBox="0 0 60 68">
      <Defs>
        <LinearGradient id="chS" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c} stopOpacity={0.3} />
          <Stop offset="1" stopColor={c} stopOpacity={0.1} />
        </LinearGradient>
        <LinearGradient id="chG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={unlocked ? '#FF5252' : '#666'} />
          <Stop offset="1" stopColor={unlocked ? '#B71C1C' : '#444'} />
        </LinearGradient>
        <LinearGradient id="chCr" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={unlocked ? '#FFE082' : '#666'} />
          <Stop offset="1" stopColor={unlocked ? '#FF6F00' : '#555'} />
        </LinearGradient>
      </Defs>
      <G opacity={op}>
        {/* Shield with premium triple border */}
        <Path d={SHIELD} fill="url(#chS)" />
        <Path d={SHIELD} fill="none" stroke={c} strokeWidth={3} strokeOpacity={0.7} />
        <Path d={SHIELD_INNER} fill="none" stroke={c} strokeWidth={1} strokeOpacity={0.25} />

        {/* Grand crown */}
        <Path d={CROWN_GRAND} fill="url(#chCr)" />
        <Rect x={20} y={17} width={20} height={3.5} rx={1.5} fill={unlocked ? '#FFB300' : '#555'} />

        {/* Crown gems */}
        <Circle cx={30} cy={7} r={2.2} fill={unlocked ? '#E53935' : '#666'} />
        <Circle cx={30} cy={7} r={1} fill={unlocked ? '#FF8A80' : '#888'} opacity={0.6} />
        <Circle cx={24} cy={11} r={1.4} fill={unlocked ? '#4FC3F7' : '#666'} />
        <Circle cx={36} cy={11} r={1.4} fill={unlocked ? '#4FC3F7' : '#666'} />

        {/* Top star */}
        <Path d={starPath(30, 2.5, 2.5)} fill={unlocked ? '#FFFFFF' : '#555'} opacity={unlocked ? 0.8 : 0.3} />

        {/* Full laurel wreaths */}
        <Path d={LAUREL_L} fill="none" stroke={unlocked ? '#FFD54F' : '#555'} strokeWidth={1.3} strokeOpacity={0.6} strokeLinecap="round" />
        <Path d={LAUREL_R} fill="none" stroke={unlocked ? '#FFD54F' : '#555'} strokeWidth={1.3} strokeOpacity={0.6} strokeLinecap="round" />

        {/* Side gems */}
        <Circle cx={10} cy={28} r={2} fill={unlocked ? '#4FC3F7' : '#555'} opacity={0.8} />
        <Circle cx={50} cy={28} r={2} fill={unlocked ? '#4FC3F7' : '#555'} opacity={0.8} />

        {/* Double ribbon tails */}
        <Path d="M10 48 L-1 58 L14 53 Z" fill={c} opacity={0.5} />
        <Path d="M50 48 L61 58 L46 53 Z" fill={c} opacity={0.5} />
        <Path d="M13 51 L6 58 L17 55 Z" fill={c} opacity={0.3} />
        <Path d="M47 51 L54 58 L43 55 Z" fill={c} opacity={0.3} />

        {/* Glove (lowered) */}
        <Path d={GLOVE_LO} fill="url(#chG)" />
        <Path d={GLOVE_KNUCKLE_LO} fill="none" stroke={unlocked ? '#FF8A80' : '#777'} strokeWidth={0.8} strokeOpacity={0.5} />
        <Path d={GLOVE_SHINE_LO} fill={unlocked ? '#FF8A80' : '#666'} opacity={0.28} />
        <Path d={GLOVE_CUFF_LO} fill={unlocked ? '#AD1457' : '#444'} />
        <Path d={GLOVE_CUFF_LINE_LO} fill="none" stroke={unlocked ? '#FF8A80' : '#555'} strokeWidth={0.5} strokeOpacity={0.4} />
      </G>
    </Svg>
  );
}


// ═════════════════════════════════════════════════════════════

const BADGE_MAP: Record<string, React.FC<{ color: string; unlocked: boolean; scale: number }>> = {
  Novice: NoviceBadge,
  Amateur: AmateurBadge,
  Contender: ContenderBadge,
  Fighter: FighterBadge,
  Elite: EliteBadge,
  Champion: ChampionBadge,
};

export function RankBadgeIcon({ tier, color, size = 1, unlocked = true }: RankBadgeIconProps) {
  const Badge = BADGE_MAP[tier] || NoviceBadge;
  return <Badge color={color} unlocked={unlocked} scale={size} />;
}
