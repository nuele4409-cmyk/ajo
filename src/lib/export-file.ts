// Saves an export to the phone's cache, then opens the share sheet (Files, WhatsApp, Mail, Drive…).
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export type ExportDone = 'shared' | 'downloaded' | 'printed';

export async function shareExport(kind: 'pdf' | 'csv', name: string, content: string): Promise<ExportDone> {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  if (kind === 'pdf') {
    const { uri } = await Print.printToFileAsync({ html: content });
    await new File(uri).move(file);
  } else {
    file.create();
    await file.write(content);
  }
  await Sharing.shareAsync(file.uri, {
    dialogTitle: name,
    mimeType: kind === 'pdf' ? 'application/pdf' : 'text/csv',
    UTI: kind === 'pdf' ? 'com.adobe.pdf' : 'public.comma-separated-values-text',
  });
  return 'shared';
}
