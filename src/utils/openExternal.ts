import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { FileOpener } from '@capacitor-community/file-opener';
import { getStoredFile } from './idbFiles';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read PDF blob'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Unexpected FileReader result'));
        return;
      }
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

export function openExternalUrl(url: string): void {
  if (!url) return;
  if (Capacitor.isNativePlatform()) {
    window.open(url, '_system');
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

async function openPdfBlob(blob: Blob, fileName: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    const objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
    window.open(objectUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    return;
  }

  const base64Data = await blobToBase64(blob);
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_') || 'document.pdf';

  const writeResult = await Filesystem.writeFile({
    path: safeName,
    data: base64Data,
    directory: Directory.Cache,
  });

  await FileOpener.open({
    filePath: writeResult.uri,
    contentType: 'application/pdf',
    openWithDefault: false,
  });
}

export async function openExamPdf(assetPath: string): Promise<void> {
  const normalizedPath = assetPath.replace(/^\/+/, '');
  const webUrl = `./${normalizedPath}`;

  if (!Capacitor.isNativePlatform()) {
    window.open(webUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  const response = await fetch(webUrl);
  if (!response.ok) {
    throw new Error(`Could not load bundled PDF (${response.status})`);
  }

  const blob = await response.blob();
  const fileName = normalizedPath.split('/').pop() || 'exam.pdf';
  await openPdfBlob(blob, fileName);
}

export async function openStoredPdf(idbFileId: string, fallbackName?: string): Promise<void> {
  const record = await getStoredFile(idbFileId);
  if (!record) {
    throw new Error('Stored PDF file was not found in offline storage.');
  }
  await openPdfBlob(record.data, record.name || fallbackName || 'attachment.pdf');
}
