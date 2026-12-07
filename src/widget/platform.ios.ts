import type { WidgetAgendaEvent } from './agenda';
import { requireOptionalNativeModule } from 'expo';
import { Directory, File } from 'expo-file-system';
import { backdropDirectory } from '../backdrop/scopes';
import type { CalendarWidgetAppearances } from './appearance';
import { widgetTimeline } from './date';
import { calendarWidgetIds } from './variants';

async function sharePhoto(directory: Directory | null, photoUri: string | undefined) {
  if (!directory || !photoUri) return;
  const source = new File(photoUri);
  if (!source.exists) return;
  directory.create({ intermediates: true, idempotent: true });
  const shared = new File(directory, source.name);
  if (!shared.exists) {
    const temporary = new File(directory, `${source.name}.incoming`);
    try {
      if (temporary.exists) temporary.delete();
      await source.copy(temporary);
      await temporary.move(shared);
    } catch (error) {
      if (temporary.exists) temporary.delete();
      throw error;
    }
  }
  return shared;
}

export async function syncHomeWidget(appearances: CalendarWidgetAppearances, agenda?: WidgetAgendaEvent[]) {
  if (!requireOptionalNativeModule('ExpoWidgets')) return;
  const [widgets, { widgetsDirectory }] = await Promise.all([
    import('./lunar-widget.ios'),
    import('expo-widgets'),
  ]);
  const directory = widgetsDirectory ? new Directory(widgetsDirectory, backdropDirectory) : null;
  const usedPhotos = new Set<string>();
  const now = new Date();
  for (const id of calendarWidgetIds) {
    const { photoUri, ...settings } = appearances[id];
    const shared = await sharePhoto(directory, photoUri);
    if (shared) usedPhotos.add(shared.name);
    if (id === 'agenda' && !agenda) continue;
    widgets[id].updateTimeline(widgetTimeline(shared ? { ...settings, photoUri: shared.uri } : settings, now, id, agenda));
  }
  if (directory?.exists) {
    for (const file of directory.list()) {
      if (file instanceof File && !usedPhotos.has(file.name)) {
        try {
          file.delete();
        } catch (error) {
          console.warn('Could not remove a previous widget background', error);
        }
      }
    }
  }
}
