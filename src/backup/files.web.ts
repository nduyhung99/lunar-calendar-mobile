import type { BackdropScope } from '../backdrop/scopes';
import { BackupError, jpegDataPrefix, maxBackupBytes } from './format';

export function pickBackup(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json,application/json';
    picker.style.display = 'none';
    document.body.appendChild(picker);
    picker.addEventListener('cancel', () => { picker.remove(); resolve(null); }, { once: true });
    picker.addEventListener('change', () => {
      const file = picker.files?.[0];
      picker.remove();
      if (!file) resolve(null);
      else if (file.size > maxBackupBytes) reject(new BackupError('size'));
      else void file.text().then(resolve, reject);
    }, { once: true });
    picker.click();
  });
}

export async function saveBackupFile(name: string, raw: string) {
  const blob = new Blob([raw], { type: 'application/json' });
  if (blob.size > maxBackupBytes) throw new BackupError('size');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function readBackupPhoto(uri: string) {
  if (!uri.startsWith(jpegDataPrefix)) throw new BackupError('image');
  return uri.slice(jpegDataPrefix.length);
}

export async function stageBackupPhoto(_scope: BackdropScope, jpeg: string) {
  const image = new Image();
  image.src = jpegDataPrefix + jpeg;
  try {
    await image.decode();
    return image.src;
  } catch {
    throw new BackupError('image');
  }
}
