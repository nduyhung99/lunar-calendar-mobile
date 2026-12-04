import { requireOptionalNativeModule } from 'expo';
import type { CalendarWidgetAppearances } from './appearance';

const lunarAndroid = requireOptionalNativeModule<{
  updateHomeWidget(appearance: string): Promise<void>;
}>('LunarAndroid');

export async function syncHomeWidget(appearance: CalendarWidgetAppearances) {
  await lunarAndroid?.updateHomeWidget(JSON.stringify(appearance));
}
