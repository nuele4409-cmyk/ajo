import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NavBar } from '@/components/controls';
import { TextLink } from '@/components/passcode-pad';
import { Button, Txt } from '@/components/ui';
import { naira } from '@/domain/format';
import { RECEIPT_FOOT, receiptFor, receiptText } from '@/domain/receipt';
import { saveReceiptImage, shareReceiptImage } from '@/lib/receipt-image';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

/** Share Receipt: the record as a card the organiser can send on WhatsApp or keep in Photos. */
export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, notify } = useStore();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const card = useRef<ComponentRef<typeof View>>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const r = receiptFor(data, id);

  if (!r) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.subtle, paddingTop: insets.top }}>
        <NavBar title="Share Receipt" onBack={() => router.back()} onSubtle />
        <Txt variant="body" color="textSecondary" align="center" style={{ marginTop: 40, paddingHorizontal: 32 }}>This record was removed, so there’s no receipt to share.</Txt>
      </View>
    );
  }
  const file = `Ajo receipt ${r.number}`;

  const share = async () => {
    setBusy(true);
    try {
      if ((await shareReceiptImage(card, file, receiptText(r))) === 'copied') notify('Receipt copied. Paste it in WhatsApp.');
    } catch {
      // Closing the share sheet without picking an app is not an error worth a message.
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    setBusy(true);
    try {
      if (await saveReceiptImage(card, file)) setSaved(true);
      else notify('Allow Ajo to add photos in Settings to save receipts.');
    } catch (e) {
      notify(e instanceof Error && e.message.includes('phone app') ? 'Saving images works in the Ajo phone app.' : 'Couldn’t save the image. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.subtle, paddingTop: insets.top }}>
      <NavBar title="Share Receipt" onBack={() => router.back()} onSubtle />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 35, paddingTop: 26, paddingBottom: 200 + insets.bottom, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.springify().stiffness(439).damping(42)} style={{ width: '100%', maxWidth: 360, borderRadius: 24, boxShadow: '0 12px 32px rgba(0,0,0,0.08)' }}>
          {/* What gets captured as the image: no shadow, so the PNG has clean rounded corners. */}
          <View ref={card} collapsable={false} accessible accessibilityLabel={receiptText(r)} style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: colors.canvas }}>
            <LinearGradient colors={[colors.brandHi, colors.brand]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 16, gap: 2 }}>
              <Txt variant="label" color="textOnDark">{r.group}</Txt>
              <Txt variant="caption" color="textOnDark" style={{ opacity: 0.8 }}>{r.title}</Txt>
            </LinearGradient>
            <View style={{ padding: 20, paddingTop: 22 }}>
              <Txt variant="number40" adjustsFontSizeToFit numberOfLines={1}>{naira(r.amount)}</Txt>
              <Txt variant="caption" color="textSecondary" style={{ marginTop: 4 }}>{r.line}</Txt>
              <View style={{ height: 1, borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.dotInactive, marginTop: 12, marginBottom: 8 }} />
              {r.rows.map((x) => (
                <View key={x.label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 6 }}>
                  <Txt variant="caption" color="textSecondary">{x.label}</Txt>
                  <Txt variant="caption" style={{ flexShrink: 1, textAlign: 'right' }}>{x.value}</Txt>
                </View>
              ))}
              <Txt variant="micro" color="textTertiary" style={{ marginTop: 6 }}>{RECEIPT_FOOT}</Txt>
            </View>
          </View>
        </Animated.View>
      </ScrollView>
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: Math.max(insets.bottom, 16) + 8, gap: 10 }}>
        <Button label="Share to WhatsApp" onPress={share} disabled={busy} testID="share-receipt" />
        <View style={{ alignItems: 'center' }}>
          {saved ? (
            <Animated.View entering={FadeIn.duration(200)}>
              <TextLink label="Saved to Photos" onPress={() => {}} disabled />
            </Animated.View>
          ) : (
            <TextLink label="Save Image" onPress={save} disabled={busy} testID="save-image" />
          )}
        </View>
      </View>
    </View>
  );
}
