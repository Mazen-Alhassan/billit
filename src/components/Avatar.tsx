import { StyleSheet, Text, View } from 'react-native';

import { avatarColors, useTheme } from '../theme';

export type AvatarSize = 'sm' | 'md' | 'lg';

const SIZES: Record<AvatarSize, { box: number; font: number }> = {
  sm: { box: 28, font: 11 },
  md: { box: 38, font: 14 },
  lg: { box: 52, font: 19 },
};

interface AvatarProps {
  name: string;
  size?: AvatarSize;
}

/**
 * Auto-generated identity avatar: a stable color picked from the curated
 * palette by hashing the name, with the person's initials.
 */
export function Avatar({ name, size = 'md' }: AvatarProps) {
  const dims = SIZES[size];

  return (
    <View
      style={[
        styles.circle,
        {
          width: dims.box,
          height: dims.box,
          borderRadius: dims.box / 2,
          backgroundColor: colorForName(name),
        },
      ]}
    >
      <Text style={[styles.initials, { fontSize: dims.font }]}>{initialsFor(name)}</Text>
    </View>
  );
}

/** Overlapping avatar stack for "splitting with N people" summaries. */
export function AvatarStack({ names, size = 'md' }: { names: string[]; size?: AvatarSize }) {
  const { colors } = useTheme();
  const overlap = SIZES[size].box * 0.3;

  return (
    <View style={styles.stack}>
      {names.map((name, index) => (
        <View
          key={name}
          style={[
            index > 0 && { marginLeft: -overlap },
            { borderWidth: 2, borderColor: colors.surface, borderRadius: 999 },
          ]}
        >
          <Avatar name={name} size={size} />
        </View>
      ))}
    </View>
  );
}

export function colorForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return avatarColors[Math.abs(hash) % avatarColors.length];
}

function initialsFor(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  stack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
