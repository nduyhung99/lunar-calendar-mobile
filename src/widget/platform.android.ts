import type { WidgetAgendaEvent } from './agenda';
import { requireOptionalNativeModule } from 'expo';
import type { CalendarWidgetAppearances } from './appearance';

const lunarAndroid = requireOptionalNativeModule<{
  updateHomeWidget(appearance: string): Promise<void>;
}>('LunarAndroid');

export async function syncHomeWidget(appearance: CalendarWidgetAppearances, agenda?: WidgetAgendaEvent[]) {
  await lunarAndroid?.updateHomeWidget(JSON.stringify({ ...appearance, agendaEvents: agenda }));
}
