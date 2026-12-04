import { Directory, File, Paths } from 'expo-file-system';
import { prepareBackdrop } from './photo';
import { backdropDirectory, isWidgetBackdrop, type BackdropAsset, type BackdropScope } from './scopes';

const directory = new Directory(Paths.document, backdropDirectory);

function storedFile(scope: BackdropScope | 'widget', filename: string | null) {
  if (!filename || !new RegExp(`^${scope}-[a-z0-9-]+\\.jpg$`).test(filename)) return null;
  return new File(directory, filename);
}

export function resolvePhoto(scope: BackdropScope, filename: string | null) {
  const file = storedFile(scope, filename) ?? (isWidgetBackdrop(scope) ? storedFile('widget', filename) : null);
  return file?.exists ? file.uri : null;
}

export function discardPhoto(scope: BackdropScope, filename: string | null) {
  try {
    const file = storedFile(scope, filename);
    if (file?.exists) file.delete();
  } catch (error) {
    console.warn('Could not remove a previous calendar background', error);
  }
}

export async function createPhoto(scope: BackdropScope, asset: BackdropAsset) {
  directory.create({ intermediates: true, idempotent: true });
  const filename = `${scope}-${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
  const next = new File(directory, filename);
  const prepared = await prepareBackdrop(asset);
  const temporary = new File(prepared.uri);
  try {
    await temporary.move(next);
  } catch (error) {
    discardPhoto(scope, filename);
    if (temporary.exists) temporary.delete();
    throw error;
  }
  return filename;
}
