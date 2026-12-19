import { router, useLocalSearchParams } from 'expo-router';
import { Platform, View } from 'react-native';

import { NavBar } from '@/components/controls';
import { Headline } from '@/components/headline';
import { Screen } from '@/components/screen';
import { Txt } from '@/components/ui';
import { guides } from '@/domain/guides';

export default function GuidePage() {
  const { guide } = useLocalSearchParams<{ guide: string }>();
  const g = guides(Platform.OS).find((x) => x.id === guide) ?? guides(Platform.OS)[0];
  return (
    <Screen header={<NavBar title="Guide" onBack={() => router.back()} />}>
      <View style={{ gap: 16, marginTop: 8 }}>
        <Headline a={g.title.a} b={g.title.b} inline />
        <Txt variant="body" color="textSecondary">{g.intro}</Txt>
      </View>
      {g.sections.map((s) => (
        <View key={s.title} style={{ gap: 12, marginTop: 6 }}>
          <Txt variant="caption" color="textSecondary" style={{ marginLeft: 4 }} accessibilityRole="header">{s.title}</Txt>
          <Txt variant="body" color="textSecondary">{s.body}</Txt>
        </View>
      ))}
    </Screen>
  );
}
