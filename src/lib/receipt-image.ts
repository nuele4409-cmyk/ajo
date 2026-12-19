// Turns the receipt card into a PNG, then shares it or saves it to Photos.
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

const snap = (ref: RefObject<ComponentRef<typeof View> | null>, name: string) => captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile', fileName: name });

export async function shareReceiptImage(ref: RefObject<ComponentRef<typeof View> | null>, name: string, _text: string): Promise<'shared' | 'copied'> {
  const uri = await snap(ref, name);
  await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share receipt' });
  return 'shared';
}

/** Asks only to add photos, never to read them. Returns false when the person says no. */
export async function saveReceiptImage(ref: RefObject<ComponentRef<typeof View> | null>, name: string): Promise<boolean> {
  const perm = await requestPermissionsAsync(true);
  if (!perm.granted) return false;
  await Asset.create(await snap(ref, name));
  return true;
}
