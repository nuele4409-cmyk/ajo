import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';

import { NavBar } from '@/components/controls';
import { Screen } from '@/components/screen';
import { Button, Card, Icon, Tap, Txt } from '@/components/ui';
import { inbox, nowKey, timeLabel, unread, type Alert, type AlertKind } from '@/domain/alerts';
import { groupByDay } from '@/domain/ajo';
import { shortDate } from '@/domain/dates';
import type { IconName } from '@/components/icons';
import { alertPermission, alertsSupported, type AlertPermission } from '@/lib/phone-alerts';
import { useStore } from '@/store/store';
import type { Colors } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

const LOOK: Record<AlertKind, { icon: IconName; bg: keyof Colors; fg: keyof Colors }> = {
  eve: { icon: 'calendar', bg: 'brandTint', fg: 'textBrand' },
  late: { icon: 'bell', bg: 'lateTint', fg: 'lateText' },
  week: { icon: 'groups', bg: 'subtle', fg: 'textPrimary' },
  due: { icon: 'bell', bg: 'subtle', fg: 'textPrimary' },
  cycle: { icon: 'end', bg: 'subtle', fg: 'textPrimary' },
};

export default function NotificationsScreen() {
  const { since } = useLocalSearchParams<{ since?: string }>();
  const { data, today } = useStore();
  const [now] = useState(nowKey);
  const items = inbox(data, today, now);
  const fresh = new Set(unread(items, since || undefined, today).map((a) => a.id));
  const days = groupByDay(items);

  // Say so when the phone has turned Ajo's notifications off.
  const [perm, setPerm] = useState<AlertPermission | undefined>();
  useEffect(() => {
    let live = true;
    if (alertsSupported) alertPermission().then((p) => live && setPerm(p)).catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  return (
    <Screen header={<NavBar title="Notifications" onBack={() => router.back()} />} fade={false}>
      {perm === 'denied' && (
        <Card style={{ gap: 10 }}>
          <Txt variant="label">Notifications are off for Ajo</Txt>
          <Txt variant="caption" color="textSecondary">Turn them on in your phone’s settings to hear about due days, late members and payouts.</Txt>
          <Button label="Open Settings" kind="soft" size="small" onPress={() => Linking.openSettings()} />
        </Card>
      )}
      {days.length === 0 && (
        <View style={{ paddingTop: 48, gap: 8, alignItems: 'center' }}>
          <Txt variant="heading" align="center">Nothing yet</Txt>
          <Txt variant="body" color="textSecondary" align="center">Ajo tells you when contributions are due, when someone is late, and the day before each payout.</Txt>
        </View>
      )}
      {days.map((d) => (
        <View key={d.date} style={{ gap: 12 }}>
          <Txt variant="caption" color="textSecondary" style={{ marginLeft: 4, marginTop: 4 }}>{d.date === today ? 'Today' : shortDate(d.date)}</Txt>
          <Card padded={false} style={{ paddingVertical: 4, paddingHorizontal: 8 }}>
            {d.items.map((a) => <AlertRow key={a.id} a={a} fresh={fresh.has(a.id)} />)}
          </Card>
        </View>
      ))}
    </Screen>
  );
}

function AlertRow({ a, fresh }: { a: Alert; fresh: boolean }) {
  const { colors } = useTheme();
  const look = LOOK[a.kind];
  const open = () => router.push({ pathname: '/group/[id]', params: { id: a.groupId, tab: 'members' } });
  return (
    <Tap accessibilityRole="button" accessibilityLabel={`${a.title}. ${a.body}. ${timeLabel(a)}${fresh ? ', new' : ''}`} onPress={open} scaleTo={0.98} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors[look.bg], alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={look.icon} size={18} color={look.fg} bg={look.bg} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="label" color={fresh ? 'textPrimary' : 'textSecondary'} numberOfLines={1}>{a.title}</Txt>
        <Txt variant="caption" color="textSecondary" numberOfLines={2}>{a.body}</Txt>
      </View>
      <Txt variant="caption" color={fresh ? 'textBrand' : 'textTertiary'}>{timeLabel(a)}</Txt>
    </Tap>
  );
}
