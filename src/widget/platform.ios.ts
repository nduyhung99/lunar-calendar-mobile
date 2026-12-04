import { requireOptionalNativeModule } from 'expo';
import type { WidgetAppearance } from './appearance';
import { widgetTimeline } from './date';

export async function syncHomeWidget(appearance: WidgetAppearance) {
  if (!requireOptionalNativeModule('ExpoWidgets')) return;
  const { default: widget } = await import('./lunar-widget.ios');
  widget.updateTimeline(widgetTimeline(appearance));
}
