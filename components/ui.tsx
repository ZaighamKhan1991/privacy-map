import React, { useId, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, ViewStyle } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';

export const colors = {
  bg: '#F7F8F3',
  card: '#FFFFFF',
  ink: '#233C36',
  muted: '#60716A',
  teal: '#246655',
  pale: '#E8F0E8',
  border: '#DDE4DB',
  controlBorder: '#7A8A80',
  amber: '#765615',
  amberBg: '#F8F0DA',
  error: '#A13535',
};
export const spacing = { xs: 4, sm: 8, md: 16, card: 24, lg: 32, xl: 48 };
export const tableText = {
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  fontSize: 14,
  lineHeight: 21,
};
export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  stack: { gap: 20 },
  grow: { flex: 1, minWidth: 0 },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 24,
    gap: 16,
  },
  h1: {
    color: colors.ink,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '600',
    letterSpacing: -0.7,
    fontFamily: Platform.OS === 'web' || Platform.OS === 'ios' ? 'Georgia' : undefined,
  },
  h2: { color: colors.ink, fontSize: 21, lineHeight: 28, fontWeight: '600', letterSpacing: -0.3 },
  body: { color: colors.ink, fontSize: 16, lineHeight: 25 },
  small: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  eyebrow: {
    color: colors.teal,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderColor: colors.controlBorder,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 16,
    color: colors.ink,
  },
});
export function Body({ children, muted = false }: { children: React.ReactNode; muted?: boolean }) {
  return <Text style={[styles.body, muted && { color: colors.muted }]}>{children}</Text>;
}
export function Small({ children }: { children: React.ReactNode }) {
  return <Text style={styles.small}>{children}</Text>;
}
export function Heading({ children, level = 2 }: { children: React.ReactNode; level?: 1 | 2 | 3 }) {
  return (
    <Text role="heading" aria-level={level} style={level === 1 ? styles.h1 : styles.h2}>
      {children}
    </Text>
  );
}
export function Card({
  children,
  style,
  testID,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
}) {
  return (
    <View testID={testID} style={[styles.card, style]}>
      {children}
    </View>
  );
}
export function Badge({ children, demo = false }: { children: React.ReactNode; demo?: boolean }) {
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        backgroundColor: demo ? colors.amberBg : colors.pale,
        alignSelf: 'flex-start',
        maxWidth: '100%',
      }}
    >
      <Text
        style={{
          color: demo ? colors.amber : colors.teal,
          fontSize: 12,
          lineHeight: 18,
          fontWeight: '600',
        }}
      >
        {children}
      </Text>
    </View>
  );
}
export type IconName =
  | 'map'
  | 'overview'
  | 'actions'
  | 'settings'
  | 'arrow'
  | 'close'
  | 'spark'
  | 'leaf'
  | 'external';
const paths: Record<IconName, string> = {
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2V5m6-2v16m6-14v16',
  overview: 'M3 3h7v7H3V3m11 0h7v7h-7V3M3 14h7v7H3v-7m11 0h7v7h-7v-7',
  actions: 'M8 4h12v17H4V4h4m0-2h8v4H8V2m0 11 3 3 6-6',
  settings: 'M4 7h16M4 17h16M8 4v6m8 4v6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  close: 'm6 6 12 12M6 18 18 6',
  spark: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3',
  leaf: 'M19 4C6 2 2 10 7 16c5 5 13 0 12-12ZM5 21l10-12',
  external: 'M14 3h7v7m0-7L10 14M10 3H3v18h18v-7',
};
export function Icon({
  name,
  size = 20,
  color = colors.teal,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function Button({
  label,
  onPress,
  variant = 'secondary',
  icon,
  disabled = false,
  selected,
  current,
  testID,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  selected?: boolean;
  current?: boolean;
  testID?: string;
}) {
  const [focused, setFocused] = useState(false);
  const primary = variant === 'primary';
  return (
    <Pressable
      testID={testID}
      role="button"
      accessibilityLabel={label}
      accessibilityState={
        Platform.OS === 'web' ? undefined : { disabled, selected: selected ?? current }
      }
      aria-pressed={selected}
      aria-current={current ? 'page' : undefined}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => ({
        minHeight: 46,
        minWidth: 44,
        maxWidth: '100%',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: variant === 'quiet' ? 8 : 16,
        paddingVertical: 11,
        borderRadius: 10,
        borderWidth: 1,
        borderColor:
          focused || selected || current
            ? colors.teal
            : primary
              ? colors.teal
              : variant === 'quiet'
                ? 'transparent'
                : colors.controlBorder,
        backgroundColor: primary
          ? colors.teal
          : selected || current || pressed
            ? colors.pale
            : variant === 'quiet'
              ? 'transparent'
              : '#FFF',
        opacity: disabled ? 0.45 : 1,
      })}
    >
      {icon && (
        <Icon
          name={icon}
          color={primary ? '#FFF' : variant === 'danger' ? colors.error : colors.teal}
        />
      )}
      <Text
        style={{
          color: primary ? '#FFF' : variant === 'danger' ? colors.error : colors.ink,
          fontSize: 14,
          fontWeight: '600',
          lineHeight: 21,
          flexShrink: 1,
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Search({
  value,
  onChange,
  label = 'Search companies',
}: {
  value: string;
  onChange: (s: string) => void;
  label?: string;
}) {
  const labelId = useId();
  return (
    <View style={{ gap: 6 }}>
      <Text nativeID={labelId} style={styles.small}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        aria-labelledby={labelId}
        placeholder="Type a company name…"
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={onChange}
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );
}
export function Filters({
  options,
  value,
  onChange,
  label = 'Category',
  disabled = false,
}: {
  options: readonly string[];
  value: string;
  onChange: (s: string) => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Small>{label}</Small>
      <View role="group" aria-label={label} style={[styles.row, { gap: 6 }]}>
        {options.map((option) => (
          <Button
            key={option}
            label={option}
            selected={option === value}
            disabled={disabled}
            onPress={() => onChange(option)}
          />
        ))}
      </View>
    </View>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <View
      aria-hidden
      style={{
        width: 44,
        height: 44,
        borderRadius: 13,
        backgroundColor: colors.pale,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: 16, color: colors.teal, fontWeight: '700' }}>
        {name
          .split(' ')
          .slice(0, 2)
          .map((s) => s[0])
          .join('')}
      </Text>
    </View>
  );
}
export function Empty({
  title,
  children,
  level = 2,
}: {
  title: string;
  children: React.ReactNode;
  level?: 1 | 2;
}) {
  return (
    <Card>
      <Icon name="leaf" size={28} />
      <Heading level={level}>{title}</Heading>
      <Body muted>{children}</Body>
    </Card>
  );
}
export function MiniMap() {
  return (
    <Svg width="100%" height={180} viewBox="0 0 360 180" aria-hidden>
      <Path
        d="M180 90 55 45M180 90 70 143M180 90 300 40M180 90 302 145"
        stroke="#BECDBF"
        strokeWidth={1.5}
        strokeDasharray="5 5"
      />
      <Circle cx={180} cy={90} r={27} fill={colors.teal} />
      {[
        [55, 45],
        [70, 143],
        [300, 40],
        [302, 145],
      ].map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={16} fill={colors.pale} stroke="#BECDBF" />
      ))}
    </Svg>
  );
}
