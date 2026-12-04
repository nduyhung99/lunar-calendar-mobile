import { Divider, HStack, Text, VStack } from '@expo/ui/swift-ui';
import {
  background, containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, opacity, padding, widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';
import type { WidgetProps } from './date';

function LunarWidget(props: WidgetProps) {
  'widget';

  const ink = props.textColor;
  const fill = props.backgroundStart === props.backgroundEnd ? props.backgroundStart : {
    type: 'linearGradient' as const,
    colors: [props.backgroundStart, props.backgroundEnd],
    startPoint: { x: 0, y: 0 },
    endPoint: { x: 1, y: 1 },
  };
  const text = (size: number, weight: 'medium' | 'semibold' | 'bold' | 'heavy') =>
    [font({ size, weight }), foregroundStyle(ink), lineLimit(1), minimumScaleFactor(0.7)];

  return (
    <HStack alignment="center" spacing={9} modifiers={[
      padding({ horizontal: 12, vertical: 8 }), frame({ maxWidth: Infinity, maxHeight: Infinity }),
      background(fill), containerBackground(fill, 'widget'), widgetURL('lunar-calendar:///'),
    ]}>
      <VStack spacing={1} modifiers={[frame({ maxWidth: Infinity })]}>
        <Text modifiers={text(12, 'semibold')}>{props.solarMonth}</Text>
        <Text modifiers={text(46, 'heavy')}>{props.solarDay}</Text>
        <Text modifiers={text(16, 'bold')}>{props.weekday}</Text>
        <Text modifiers={text(12, 'medium')}>{props.solarYear}</Text>
      </VStack>
      <Divider modifiers={[frame({ height: 88 }), opacity(0.45)]} />
      <VStack spacing={3} modifiers={[frame({ maxWidth: Infinity })]}>
        <Text modifiers={text(11, 'semibold')}>{props.lunarMonth}</Text>
        <Text modifiers={text(27, 'heavy')}>{props.lunarDay}</Text>
        <Text modifiers={text(12, 'semibold')}>{props.lunarYear}</Text>
        <Text modifiers={text(12, 'bold')}>{props.rating}</Text>
        <Text modifiers={text(11, 'semibold')}>{props.ratingScore}</Text>
      </VStack>
    </HStack>
  );
}

export default createWidget('LunarCalendarWidget', LunarWidget, {
  solarMonth: 'Dương lịch', solarDay: '—', weekday: '', solarYear: '',
  lunarMonth: 'Âm lịch', lunarDay: '—', lunarYear: '', rating: 'Mở Lịch Âm', ratingScore: '',
  textColor: '#FFFFFF', backgroundStart: '#1742CD', backgroundEnd: '#235DE8', language: 'vi',
});
