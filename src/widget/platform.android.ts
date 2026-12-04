import { requireOptionalNativeModule } from 'expo';
import type { WidgetAppearance } from './appearance';

const lunarAndroid = requireOptionalNativeModule<{
  updateHomeWidget(textColor: string, backgroundStart: string, backgroundEnd: string, decorated: boolean, language: string): Promise<void>;
}>('LunarAndroid');

export async function syncHomeWidget({ textColor, backgroundStart, backgroundEnd, decorated, language }: WidgetAppearance) {
  await lunarAndroid?.updateHomeWidget(textColor, backgroundStart, backgroundEnd, decorated, language);
}
