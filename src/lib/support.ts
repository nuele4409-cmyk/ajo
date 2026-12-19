// Send Feedback and Report a Problem: a WhatsApp message to the Ajo team, never the ledger itself.
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { Linking, Platform, Share } from 'react-native';

import { SUPPORT_WHATSAPP } from '@/config';

export const hasSupportWhatsApp = SUPPORT_WHATSAPP.length > 0;

/** "Ajo 1.0" from app.json's version. */
export const appVersion = () => `Ajo ${(Constants.expoConfig?.version ?? '1.0').split('.').slice(0, 2).join('.')}`;

const device = () => (Platform.OS === 'web' ? 'Web' : `${Platform.OS === 'ios' ? 'iOS' : 'Android'} ${Platform.Version}`);

/** Opens WhatsApp (or the share sheet when no support number is set). Returns 'copied' when it could only copy. */
export async function sendToSupport(kind: 'feedback' | 'problem', text = ''): Promise<'sent' | 'copied'> {
  const head = `${kind === 'problem' ? 'Problem report' : 'Feedback'} · ${appVersion()} · ${device()}`;
  const message = text ? `${head}\n\n${text}` : `${head}\n\n`;
  if (hasSupportWhatsApp) {
    try {
      await Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(message)}`);
      return 'sent';
    } catch {}
  } else if (Platform.OS !== 'web' || typeof navigator?.share === 'function') {
    try {
      await Share.share({ message });
      return 'sent';
    } catch {}
  }
  await Clipboard.setStringAsync(message);
  return 'copied';
}
