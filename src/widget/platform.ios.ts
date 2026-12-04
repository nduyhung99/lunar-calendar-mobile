import { requireOptionalNativeModule } from 'expo';
import { Directory, File } from 'expo-file-system';
import { backdropDirectory } from '../backdrop/scopes';
import type { WidgetAppearance } from './appearance';
import { widgetTimeline } from './date';

export async function syncHomeWidget(appearance: WidgetAppearance) {
  if (!requireOptionalNativeModule('ExpoWidgets')) return;
  const [{ default: widget }, { widgetsDirectory }] = await Promise.all([
    import('./lunar-widget.ios'),
    import('expo-widgets'),
  ]);
  const directory = widgetsDirectory ? new Directory(widgetsDirectory, backdropDirectory) : null;
  const { photoUri, ...settings } = appearance;
  let sharedPhoto: File | undefined;
  if (directory && photoUri) {
    const source = new File(photoUri);
    if (source.exists) {
      directory.create({ intermediates: true, idempotent: true });
      sharedPhoto = new File(directory, source.name);
      if (!sharedPhoto.exists) {
        const temporary = new File(directory, `${source.name}.incoming`);
        try {
          if (temporary.exists) temporary.delete();
          await source.copy(temporary);
          await temporary.move(sharedPhoto);
        } catch (error) {
          if (temporary.exists) temporary.delete();
          throw error;
        }
      }
    }
  }

  widget.updateTimeline(widgetTimeline(sharedPhoto ? { ...settings, photoUri: sharedPhoto.uri } : settings));
  if (directory?.exists) {
    for (const file of directory.list()) {
      if (file instanceof File && file.name !== sharedPhoto?.name) {
        try {
          file.delete();
        } catch (error) {
          console.warn('Could not remove a previous widget background', error);
        }
      }
    }
  }
}
