import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ChoiceGroup, NavBar, Sheet } from '@/components/controls';
import { Field, PickerField } from '@/components/form';
import { RowGroup, SettingsRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Button, Txt } from '@/components/ui';
import { dateRange, exportFileName, exportItems, exportTitle, ledgerCSV, ledgerHTML, type ExportFormat, type ExportPeriod } from '@/domain/export';
import { plural } from '@/domain/format';
import { shareExport } from '@/lib/export-file';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';
import { radius } from '@/theme/tokens';

/** Export Ledger: one group or all of them, this round / 3 months / all time, as a PDF or a CSV for Excel. */
export default function ExportLedger() {
  const { data, today, notify } = useStore();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ groupId?: string }>();
  const [groupId, setGroupId] = useState<string>(data.groups.some((g) => g.id === params.groupId) ? params.groupId! : 'all');
  const [period, setPeriod] = useState<ExportPeriod>('all');
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);

  const pick = { groupId, period };
  const items = exportItems(data, pick, today);
  const title = exportTitle(data, pick);
  const label = format === 'pdf' ? 'PDF' : 'CSV';

  const run = async () => {
    setBusy(true);
    try {
      const name = exportFileName(title, today, format);
      const done = await shareExport(format, name, format === 'pdf' ? ledgerHTML(data, pick, items, today) : ledgerCSV(data, items));
      if (done === 'downloaded') notify('Ledger downloaded');
    } catch {
      notify('Couldn’t export the ledger. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      header={<NavBar title="Export Ledger" onBack={() => router.back()} />}
      footer={<Button label={busy ? 'Exporting…' : `Export ${label}`} disabled={busy || items.length === 0} onPress={run} testID="export" />}
    >
      <Field label="Group">
        <PickerField value={title} icon="chevronDown" onPress={() => setPicking(true)} accessibilityLabel={`Group: ${title}`} />
      </Field>
      <Field label="Period">
        <ChoiceGroup<ExportPeriod> label="Period" fill="grow" value={period} onChange={setPeriod} options={[{ value: 'round', label: 'This Round' }, { value: '3m', label: '3 Months' }, { value: 'all', label: 'All Time' }]} />
      </Field>
      <Field label="Format">
        <ChoiceGroup<ExportFormat> label="Format" value={format} onChange={setFormat} options={[{ value: 'pdf', label: 'PDF' }, { value: 'csv', label: 'CSV · Excel' }]} />
      </Field>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: radius.card, backgroundColor: colors.subtle, marginTop: 8 }}>
        <View style={{ width: 44, height: 56, borderRadius: 6, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.hairline, paddingHorizontal: 8, paddingTop: 9, gap: 5 }}>
          <View style={{ height: 3, borderRadius: 2, backgroundColor: colors.brand }} />
          {[1, 0.8, 1, 0.6].map((w, i) => (
            <View key={i} style={{ height: 2.5, width: `${w * 100}%`, borderRadius: 2, backgroundColor: colors.tickEmpty }} />
          ))}
        </View>
        <Animated.View key={`${groupId}-${period}`} entering={FadeIn.duration(180)} style={{ flex: 1, gap: 2 }}>
          <Txt variant="label" numberOfLines={1}>Ajo ledger · {title}</Txt>
          <Txt variant="caption" color="textSecondary">
            {items.length ? `${plural(items.length, 'entry', 'entries')} · ${dateRange(items)}` : period === 'all' ? 'Nothing recorded yet' : 'Nothing recorded in this period'}
          </Txt>
        </Animated.View>
      </View>
      <Txt variant="caption" color="textTertiary" style={{ paddingHorizontal: 4 }}>
        {format === 'pdf' ? 'A statement you can print or send to members, with totals at the top.' : 'Opens in Excel, Google Sheets or Numbers. Amounts are plain numbers, so they add up.'}
      </Txt>
      <Sheet open={picking} onClose={() => setPicking(false)} title="Group" centerTitle>
        <RowGroup>
          {[{ id: 'all', name: 'All groups' }, ...data.groups].map((g) => (
            <SettingsRow
              key={g.id}
              icon={g.id === 'all' ? 'groups' : 'ledger'}
              label={g.name}
              check={groupId === g.id}
              onPress={() => {
                setGroupId(g.id);
                setPicking(false);
              }}
            />
          ))}
        </RowGroup>
      </Sheet>
    </Screen>
  );
}
