import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator } from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import { backdropDirectory, type BackdropScope } from '../backdrop/scopes';
import { BackupError, maxBackupBytes } from './format';

export async function pickBackup() {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', 'application/octet-stream'], copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const file = new File(asset.uri);
  if ((asset.size ?? file.size ?? 0) > maxBackupBytes) throw new BackupError('size');
  return file.text();
}

export async function saveBackupFile(name: string, raw: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is unavailable');
  const directory = new Directory(Paths.cache, 'calendar-backups');
  directory.create({ intermediates: true, idempotent: true });
  const file = new File(directory, name);
  file.create({ overwrite: true });
  await file.write(raw);
  if ((file.size ?? 0) > maxBackupBytes) {
    file.delete();
    throw new BackupError('size');
  }
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}

export async function readBackupPhoto(uri: string) {
  return new File(uri).base64();
}

export async function stageBackupPhoto(scope: BackdropScope, jpeg: string) {
  const directory = new Directory(Paths.document, backdropDirectory);
  directory.create({ intermediates: true, idempotent: true });
  const file = new File(directory, `${scope}-${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`);
  file.create();
  try {
    await file.write(jpeg, { encoding: 'base64' });
    const context = ImageManipulator.manipulate(file.uri);
    try {
      const image = await context.renderAsync();
      image.release();
    } catch {
      throw new BackupError('image');
    } finally {
      context.release();
    }
    return file.name;
  } catch (error) {
    if (file.exists) file.delete();
    throw error;
  }
}
