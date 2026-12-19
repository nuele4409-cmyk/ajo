import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ChoiceGroup, NavBar } from '@/components/controls';
import { Screen } from '@/components/screen';
import { Button, Icon, Txt } from '@/components/ui';
import { currentRound, roundCount, roundSummary } from '@/domain/ajo';
import { firstName, plural } from '@/domain/format';
import { hasPhone, reminderMessage, smsUrl, whatsAppUrl } from '@/domain/remind';
import { useStore } from '@/store/store';
import { radius, type } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

type Via = 'whatsapp' | 'sms' | 'copy';
const VERB: Record<Via, string> = { whatsapp: 'Open WhatsApp', sms: 'Open Messages', copy: 'Copy Message' };

export default function SendReminder() {
  const { groupId, memberId } = useLocalSearchParams<{ groupId: string; memberId?: string }>();
  const { group, data, today, organiserName, notify } = useStore();
  const { colors } = useTheme();
  const g = group(groupId);
  const r = g ? Math.min(currentRound(g, today), roundCount(g)) : 1;
  const owing = g ? roundSummary(g, data.payments, r, today).owing : [];
  const [picked, setPicked] = useState<string[]>(() => (memberId && owing.some((o) => o.member.id === memberId) ? [memberId] : owing.map((o) => o.member.id)));
  const [sent, setSent] = useState<string[]>([]);
  const [via, setVia] = useState<Via>('whatsapp');
  const [edits, setEdits] = useState<Record<string, string>>({});
  if (!g) return null;

  // People go one at a time, in the order they're listed; each gets their own message.
  const queue = owing.filter((o) => picked.includes(o.member.id));
  const next = queue.find((o) => !sent.includes(o.member.id));
  const text = next ? (edits[next.member.id] ?? reminderMessage(g, next, today, organiserName)) : '';
  const noPhone = !!next && via !== 'copy' && !hasPhone(next.member);
  const how: Via = noPhone ? 'copy' : via;
  const step = next ? queue.indexOf(next) + 1 : 0;
  const label = !next ? 'Pick someone' : `${noPhone ? 'Copy Message' : VERB[how]}${queue.length > 1 ? ` · ${step} of ${queue.length}` : ''}`;

  const toggle = (id: string) => {
    if (sent.includes(id)) return;
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  const leave = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/group/[id]', params: { id: groupId } }));

  const send = async () => {
    if (!next) return;
    const m = next.member;
    if (how === 'copy') await Clipboard.setStringAsync(text);
    else await Linking.openURL(how === 'whatsapp' ? whatsAppUrl(m, text) : smsUrl(m, text, Platform.OS === 'ios')).catch(() => Clipboard.setStringAsync(text));
    const done = [...sent, m.id];
    setSent(done);
    if (queue.every((o) => done.includes(o.member.id))) {
      const copied = how === 'copy' && queue.length === 1;
      const one = queue.length === 1 ? firstName(queue[0].member) : plural(queue.length, 'member');
      notify(copied ? `Reminder for ${one} copied` : queue.length === 1 ? `Reminder sent to ${one}` : `Reminders sent to ${one}`);
      leave();
    } else if (how === 'copy') {
      notify(`Message for ${firstName(m)} copied`);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen header={<NavBar title="Send Reminder" onBack={leave} />} footer={<Button label={label} disabled={!next} onPress={send} testID="send" />}>
        <View style={{ gap: 10 }}>
          <Txt variant="caption" color="textSecondary">To · {plural(owing.length, 'member')} owing</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {owing.map((o) => {
              const done = sent.includes(o.member.id);
              const on = picked.includes(o.member.id);
              return (
                <Pressable
                  key={o.member.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on, disabled: done }}
                  accessibilityLabel={`${o.member.name}${done ? ', sent' : ''}`}
                  onPress={() => toggle(o.member.id)}
                  style={{ minHeight: 40, paddingVertical: 6, borderRadius: radius.pill, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: done ? colors.brandTint : on ? colors.brand : 'transparent', borderWidth: on || done ? 0 : 1, borderColor: colors.hairline }}
                >
                  {done && <Icon name="check" size={16} color="textBrand" bg="brandTint" />}
                  <Txt variant="label" color={done ? 'textBrand' : on ? 'textOnDark' : 'textPrimary'}>{o.member.name}</Txt>
                </Pressable>
              );
            })}
          </View>
        </View>

        {next ? (
          <Animated.View key={next.member.id} entering={FadeIn.duration(200)} style={{ gap: 10 }}>
            <Txt variant="caption" color="textSecondary">Message to {firstName(next.member)}</Txt>
            <View style={{ backgroundColor: colors.subtle, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12 }}>
              <TextInput
                accessibilityLabel={`Message to ${next.member.name}`}
                multiline
                value={text}
                onChangeText={(t) => setEdits((e) => ({ ...e, [next.member.id]: t }))}
                selectionColor={colors.brand}
                style={[type.body, { color: colors.textPrimary, minHeight: 120, textAlignVertical: 'top', outlineWidth: 0, outlineStyle: 'none' } as object]}
                testID="message"
              />
            </View>
            <Txt variant="caption" color="textTertiary">
              {noPhone ? `No phone number saved for ${firstName(next.member)}, so this one is copied for you to paste.` : 'Each person gets their own amount and date. Tap to edit.'}
            </Txt>
          </Animated.View>
        ) : (
          <Txt variant="body" color="textSecondary">{owing.length ? 'Pick who to remind.' : `Everyone has paid Round ${r}.`}</Txt>
        )}

        <View style={{ gap: 10 }}>
          <Txt variant="caption" color="textSecondary">Send with</Txt>
          <ChoiceGroup<Via> label="Send with" value={via} onChange={setVia} fill={false} options={[{ value: 'whatsapp', label: 'WhatsApp' }, { value: 'sms', label: 'SMS' }, { value: 'copy', label: 'Copy' }]} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
