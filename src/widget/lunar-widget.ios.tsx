import { Circle, Divider, HStack, Image, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  background, containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, offset,
  opacity, padding, rotationEffect, strokeBorder, widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { WidgetProps } from './date';

function LunarWidget(props: WidgetProps, environment: WidgetEnvironment) {
  'widget';

  const compact = environment.widgetFamily === 'systemSmall';
  const ink = props.textColor;
  const fill = props.backgroundStart === props.backgroundEnd ? props.backgroundStart : {
    type: 'linearGradient' as const,
    colors: [props.backgroundStart, props.backgroundEnd],
    startPoint: { x: 0, y: 0 },
    endPoint: { x: 1, y: 1 },
  };
  const text = (size: number, weight: 'medium' | 'semibold' | 'bold' | 'heavy', lines = 1) =>
    [font({ size, weight }), foregroundStyle(ink), lineLimit(lines), minimumScaleFactor(0.7)];

  return (
    <ZStack alignment="topTrailing" modifiers={[
      frame({ maxWidth: Infinity, maxHeight: Infinity }),
      background(fill), containerBackground(fill, 'widget'), widgetURL('lunar-calendar:///'),
    ]}>
      {props.decorated && (
        <>
          <Circle modifiers={[strokeBorder({ content: ink, shape: 'circle' }), frame({ width: 136, height: 136 }), opacity(0.16), offset({ x: 45, y: -48 })]} />
          <Circle modifiers={[foregroundStyle(ink), frame({ width: 93, height: 93 }), opacity(0.13), offset({ x: 23, y: -26 })]} />
          <Image systemName="moon" modifiers={[font({ size: 22 }), foregroundStyle(ink), opacity(0.3),
            rotationEffect(-17), offset({ x: -11, y: 9 })]} />
        </>
      )}
      <HStack alignment="center" spacing={compact ? 4 : 9} modifiers={[
        padding({ horizontal: compact ? 7 : 12, vertical: 8 }), frame({ maxWidth: Infinity, maxHeight: Infinity }),
      ]}>
        <VStack spacing={1} modifiers={[frame({ maxWidth: Infinity })]}>
          <Text modifiers={text(compact ? 10 : 12, 'semibold')}>{props.solarMonth}</Text>
          <Text modifiers={text(compact ? 35 : 46, 'heavy')}>{props.solarDay}</Text>
          <Text modifiers={text(compact ? 12 : 16, 'bold')}>{props.weekday}</Text>
          <Text modifiers={text(compact ? 10 : 12, 'medium')}>{props.solarYear}</Text>
        </VStack>
        <Divider modifiers={[frame({ height: compact ? 76 : 88 }), opacity(0.45)]} />
        <VStack spacing={compact ? 1 : 3} modifiers={[frame({ maxWidth: Infinity })]}>
          <Text modifiers={text(compact ? 10 : 11, 'semibold', compact ? 2 : 1)}>{compact ? props.compactLunarMonth : props.lunarMonth}</Text>
          <Text modifiers={text(compact ? 23 : 27, 'heavy')}>{props.lunarDay}</Text>
          <Text modifiers={text(compact ? 10 : 12, 'semibold', compact ? 2 : 1)}>{compact ? props.compactLunarYear : props.lunarYear}</Text>
          <Text modifiers={text(compact ? 10 : 12, 'bold', compact ? 2 : 1)}>{props.rating}</Text>
          <Text modifiers={text(compact ? 10 : 11, 'semibold')}>{props.ratingScore}</Text>
        </VStack>
      </HStack>
    </ZStack>
  );
}

export default createWidget('LunarCalendarWidget', LunarWidget, {
  solarMonth: 'Dương lịch', solarDay: '—', weekday: '', solarYear: '',
  lunarMonth: 'Âm lịch', lunarDay: '—', lunarYear: '', compactLunarMonth: 'Âm lịch', compactLunarYear: '',
  rating: 'Mở Lịch Âm', ratingScore: '', decorated: true,
  textColor: '#FFFFFF', backgroundStart: '#1742CD', backgroundEnd: '#235DE8', language: 'vi',
});
