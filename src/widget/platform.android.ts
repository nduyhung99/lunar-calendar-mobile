import { requireOptionalNativeModule } from 'expo';
import type { WidgetAppearance } from './appearance';

const lunarAndroid = requireOptionalNativeModule<{
  updateHomeWidget(textColor: string, backgroundStart: string, backgroundEnd: string, language: string): Promise<void>;
}>('LunarAndroid');

export async function syncHomeWidget({ textColor, backgroundStart, backgroundEnd, language }: WidgetAppearance) {
  await lunarAndroid?.updateHomeWidget(textColor, backgroundStart, backgroundEnd, language);
}
