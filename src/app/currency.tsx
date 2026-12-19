import { router } from 'expo-router';

import { NavBar } from '@/components/controls';
import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/ui';
import { CURRENCIES } from '@/domain/format';
import { useStore } from '@/store/store';

/** The symbol on every amount. Nothing is converted. */
export default function Currency() {
  const { data, setPrefs } = useStore();
  const code = data.prefs?.currency ?? 'NGN';
  return (
    <Screen header={<NavBar title="Currency" onBack={() => router.back()} />}>
      <Txt variant="caption" color="textSecondary" style={{ marginLeft: 4, marginTop: 8 }}>Show amounts in</Txt>
      <RowGroup>
        {CURRENCIES.map((c) => (
          <SettingsRow key={c.code} {...(c.code === 'NGN' ? { icon: 'naira' as const } : { glyph: c.symbol })} label={`${c.name} (${c.symbol})`} check={code === c.code} onPress={() => setPrefs({ currency: c.code })} />
        ))}
      </RowGroup>
      <Txt variant="caption" color="textTertiary" style={{ paddingHorizontal: 4 }}>Ajo only changes the symbol. It never converts money.</Txt>
    </Screen>
  );
}
