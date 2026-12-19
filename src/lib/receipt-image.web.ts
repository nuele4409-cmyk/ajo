// The web build shares the receipt as text; saving an image needs the phone app.
import * as Clipboard from 'expo-clipboard';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

export async function shareReceiptImage(_ref: RefObject<ComponentRef<typeof View> | null>, _name: string, text: string): Promise<'shared' | 'copied'> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    await navigator.share({ text });
    return 'shared';
  }
  await Clipboard.setStringAsync(text);
  return 'copied';
}

export async function saveReceiptImage(_ref: RefObject<ComponentRef<typeof View> | null>, _name: string): Promise<boolean> {
  throw new Error('Saving images works in the phone app');
}
