import { router } from 'expo-router';
import { Platform } from 'react-native';

import { NavBar } from '@/components/controls';
import { Section } from '@/components/group-settings';
import { SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/ui';
import { guides } from '@/domain/guides';
import { appVersion, hasSupportWhatsApp, sendToSupport } from '@/lib/support';
import { useStore } from '@/store/store';

export default function Help() {
  const { notify } = useStore();
  const feedback = async () => {
    if ((await sendToSupport('feedback')) === 'copied') notify('Copied. Paste it into a message to us');
  };
  return (
    <Screen header={<NavBar title="Help & Feedback" onBack={() => router.back()} />}>
      <Section title="How it works">
        {guides(Platform.OS).map((g) => (
          <SettingsRow key={g.id} icon="help" label={g.row} onPress={() => router.push({ pathname: '/help/[guide]', params: { guide: g.id } })} />
        ))}
      </Section>
      <Section title="Talk to us">
        <SettingsRow icon="chat" label="Send Feedback" value={hasSupportWhatsApp ? 'WhatsApp' : undefined} onPress={feedback} />
        <SettingsRow icon="chat" label="Report a Problem" onPress={() => router.push('/help/report')} />
      </Section>
      <Txt variant="caption" color="textTertiary" style={{ paddingHorizontal: 4 }}>
        {appVersion()}. Your ledger stays on this phone. We never see your money or your members.
      </Txt>
    </Screen>
  );
}
