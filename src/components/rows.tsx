import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme';
import { font, track } from '@/theme/tokens';
import { Avatar, Icon, Pill, Switch, Tap, Txt } from './ui';
import type { IconName } from './icons';
import type { ReactNode } from 'react';

// ---- Member row ----------------------------------------------------------

export function MemberRow({ name, sub, you, right, onPress, plainName }: { name: string; sub: string; you?: boolean; right?: ReactNode; onPress?: () => void; plainName?: boolean }) {
  return (
    <Tap accessibilityRole="button" disabled={!onPress} onPress={onPress} scaleTo={0.98} style={{ minHeight: 64, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12 }}>
      <Avatar name={name} you={you} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="label" numberOfLines={1}>
          {you && !plainName ? `${name} (You)` : name}
        </Txt>
        <Txt variant="caption" color="textSecondary" numberOfLines={2}>
          {sub}
        </Txt>
      </View>
      {right}
    </Tap>
  );
}

// ---- Ledger entry -----------------------------------------------------------

export function LedgerEntry({ title, sub, amount, direction, muted, struck, late, onPress }: { title: string; sub: string; amount: string; direction: 'in' | 'out' | 'due'; muted?: boolean; /** Cancelled: greyed, the amount struck through. */ struck?: boolean; late?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  const iconBg = late ? colors.lateTint : direction === 'out' || struck ? colors.subtle : colors.brandTint;
  const iconName = late ? 'calendar' : direction === 'out' ? 'arrowOut' : 'arrowIn';
  const iconColor = late ? 'lateText' : struck ? 'textSecondary' : direction === 'out' ? 'textPrimary' : 'textBrand';
  return (
    <Tap accessibilityRole="button" disabled={!onPress} onPress={onPress} scaleTo={0.98} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: iconBg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={iconName} size={18} color={iconColor} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="label" color={struck ? 'textSecondary' : 'textPrimary'} numberOfLines={1}>
          {title}
        </Txt>
        <Txt variant="caption" color="textSecondary" numberOfLines={2}>
          {sub}
        </Txt>
      </View>
      <Txt variant="label" color={late ? 'lateText' : muted || struck || direction === 'due' ? 'textSecondary' : direction === 'in' ? 'textBrand' : 'textPrimary'} style={struck ? { textDecorationLine: 'line-through' } : undefined}>
        {amount}
      </Txt>
    </Tap>
  );
}

// ---- Payout order row (timeline) -----------------------------------------------

export function PayoutRow({ round, name, sub, state, meta, last, onPress }: { round: number; name: string; sub: string; state: 'done' | 'current' | 'upcoming'; meta: string; last?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  const marker = state === 'done' ? colors.brand : state === 'current' ? colors.lime : colors.subtle;
  const markerText = state === 'done' ? 'textOnDark' : state === 'current' ? 'textOnLime' : 'textSecondary';
  return (
    <Tap accessibilityRole="button" disabled={!onPress} onPress={onPress} scaleTo={0.98} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, minHeight: 64, paddingVertical: 8, borderRadius: 20 }, state === 'current' && { backgroundColor: colors.brandTint }]}>
      <View style={{ alignItems: 'center', width: 32 }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: marker, alignItems: 'center', justifyContent: 'center' }}>
          {state === 'done' ? <Icon name="check" size={16} color="textOnDark" /> : <Txt variant="caption" color={markerText}>{round}</Txt>}
        </View>
        {!last && <View style={{ position: 'absolute', top: 40, width: 2, height: 26, borderRadius: 1, backgroundColor: state === 'done' ? colors.brand : colors.hairline }} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="label" numberOfLines={1}>{name}</Txt>
        <Txt variant="caption" color="textSecondary" numberOfLines={2}>{sub}</Txt>
      </View>
      {state === 'current' ? <Pill label={meta} tone="lime" /> : <Txt variant="caption" color={state === 'done' ? 'textBrand' : 'textSecondary'}>{meta}</Txt>}
    </Tap>
  );
}

// ---- Settings row -------------------------------------------------------------

export function SettingsRow({ icon, glyph, label, value, onPress, toggle, onToggle, danger, check }: { icon?: IconName; /** A short symbol in the icon circle, such as "GH₵". */ glyph?: string; label: string; value?: string; onPress?: () => void; toggle?: boolean; onToggle?: (v: boolean) => void; danger?: boolean; check?: boolean }) {
  const { colors } = useTheme();
  const body = (
    <>
      {(icon || glyph) && (
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: danger ? colors.lateTint : colors.subtle, alignItems: 'center', justifyContent: 'center' }}>
          {glyph ? (
            <Txt variant="caption" style={{ ...font.semibold, fontSize: glyph.length > 2 ? 10 : 15, letterSpacing: track(-0.2) }}>{glyph}</Txt>
          ) : (
            icon && <Icon name={icon} size={18} color={danger ? 'lateText' : 'textPrimary'} bg={danger ? 'lateTint' : 'subtle'} />
          )}
        </View>
      )}
      <Txt variant="body" color={danger ? 'lateText' : 'textPrimary'} style={{ flex: 1 }}>{label}</Txt>
      {value !== undefined && <Txt variant="caption" color="textSecondary">{value}</Txt>}
      {toggle !== undefined && <Switch value={toggle} onChange={onToggle} label={label} />}
      {check && <Icon name="check" size={20} color="textBrand" />}
      {onPress && toggle === undefined && check === undefined && <Icon name="chevronRight" size={18} color="textTertiary" />}
    </>
  );
  const style = { minHeight: 56, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingHorizontal: 12, paddingVertical: 10 };
  return onPress ? (
    <Tap accessibilityRole="button" onPress={onPress} scaleTo={0.98} style={style}>{body}</Tap>
  ) : (
    <View style={style}>{body}</View>
  );
}

export function RowGroup({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={{ backgroundColor: colors.canvas, borderRadius: 24, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline, paddingVertical: 4, paddingHorizontal: 8, overflow: 'hidden' }}>{children}</View>;
}
