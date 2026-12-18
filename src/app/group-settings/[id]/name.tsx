import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, TextInput } from 'react-native';

import { NavBar } from '@/components/controls';
import { Field, TextField } from '@/components/form';
import { backToSettings, useHeldGroup } from '@/components/group-settings';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui';
import { useStore } from '@/store/store';

export default function GroupName() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { renameGroup } = useStore();
  const g = useHeldGroup(id);
  const [name, setName] = useState(g?.name ?? '');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    const t = setTimeout(() => input.current?.focus(), 350); // after the screen slides in
    return () => clearTimeout(t);
  }, []);
  const clean = name.trim();
  const canSave = !!g && clean.length > 0 && clean !== g.name;
  const save = () => {
    if (!g || !canSave) return;
    renameGroup(g.id, clean);
    backToSettings(g.id);
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen header={<NavBar title="Group Name" onBack={() => router.back()} />} footer={<Button label="Save" disabled={!canSave} onPress={save} testID="save" />} fade={false}>
        <Field label="Group name" hint="Members see this name on reminders and receipts." error={clean ? null : 'A group needs a name.'}>
          <TextField inputRef={input} value={name} onChangeText={(t) => setName(t.slice(0, 40))} placeholder="Group name" returnKeyType="done" onSubmit={save} testID="group-name" />
        </Field>
      </Screen>
    </KeyboardAvoidingView>
  );
}
