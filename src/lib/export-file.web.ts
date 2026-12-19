// On the web: CSV downloads; PDF opens the browser's print dialog, where "Save as PDF" lives.
export type ExportDone = 'shared' | 'downloaded' | 'printed';

export async function shareExport(kind: 'pdf' | 'csv', name: string, content: string): Promise<ExportDone> {
  if (kind === 'csv') {
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'downloaded';
  }
  const frame = Object.assign(document.createElement('iframe'), { title: name });
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(content);
  doc.close();
  await new Promise((r) => setTimeout(r, 100));
  frame.contentWindow?.print();
  setTimeout(() => frame.remove(), 60_000);
  return 'printed';
}
