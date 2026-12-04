import { requireOptionalNativeModule } from 'expo';
import type { WidgetAppearance } from './appearance';

const lunarAndroid = requireOptionalNativeModule<{
  updateHomeWidget(appearance: string): Promise<void>;
}>('LunarAndroid');

export async function syncHomeWidget(appearance: WidgetAppearance) {
  await lunarAndroid?.updateHomeWidget(JSON.stringify(appearance));
}
