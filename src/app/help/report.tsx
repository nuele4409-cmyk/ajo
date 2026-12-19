import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, TextInput, View } from 'react-native';

import { NavBar } from '@/components/controls';
import { Screen } from '@/components/screen';
import { Button, Txt } from '@/components/ui';
import { hasSupportWhatsApp, sendToSupport } from '@/lib/support';
import { useStore } from '@/store/store';
import { font, radius, type } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

export default function Report() {
  const { colors } = useTheme();
  const { notify } = useStore();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const send = async () => {
    const r = await sendToSupport('problem', text.trim());
    notify(r === 'copied' ? 'Report copied. Paste it into a message to us' : hasSupportWhatsApp ? 'Thanks. We’ll reply on WhatsApp' : 'Thanks for telling us');
    router.back();
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen fade={false} header={<NavBar title="Report a Problem" onBack={() => router.back()} />} footer={<Button label="Send" disabled={!text.trim()} onPress={send} testID="send-report" />}>
        <View style={{ gap: 8 }}>
          <Txt variant="caption" color="textSecondary">What went wrong?</Txt>
          <TextInput
            testID="report"
            accessibilityLabel="What went wrong?"
            autoFocus
            multiline
            numberOfLines={Platform.OS === 'web' ? 1 : undefined}
            value={text}
            onChangeText={setText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Round 5 shows the wrong date"
            placeholderTextColor={colors.textTertiary}
            selectionColor={colors.brand}
            style={[type.body, { minHeight: 56, maxHeight: 180, borderRadius: radius.tile, borderWidth: 1.5, borderColor: focused ? colors.brand : 'transparent', backgroundColor: focused ? colors.canvas : colors.subtle, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14, color: colors.textPrimary, fontFamily: font.regular, textAlignVertical: 'top', outlineWidth: 0, outlineStyle: 'none' } as object]}
          />
          <Txt variant="caption" color="textTertiary">{hasSupportWhatsApp ? 'We’ll reply on WhatsApp. ' : ''}Your ledger and members are never sent.</Txt>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
