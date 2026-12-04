import { Circle, Divider, HStack, Image, Rectangle, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  aspectRatio, background, clipped, containerBackground, cornerRadius, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, offset,
  opacity, padding, resizable, rotationEffect, scaleEffect, strokeBorder, widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { WidgetProps } from './date';

function LunarWidget(props: WidgetProps, environment: WidgetEnvironment) {
  'widget';

  const compact = environment.widgetFamily === 'systemSmall';
  const ink = props.textColor;
  const fontScale = (props.fontSize ?? 100) / 100;
  const frameWidth = (props.frameWidth ?? props.frameSize ?? 100) / 100;
  const frameHeight = (props.frameHeight ?? props.frameSize ?? 100) / 100;
  const contentSize = props.contentSize ?? 100;
  const contentScale = contentSize / 100;
  const spacingScale = Math.min(1, fontScale);
  const stackLunar = contentSize < 90;
  const lunarMonth = stackLunar ? props.stackedLunarMonth : compact ? props.compactLunarMonth : props.lunarMonth;
  const lunarYear = stackLunar ? props.stackedLunarYear : compact ? props.compactLunarYear : props.lunarYear;
  const backgroundOpacity = 1 - (props.transparency ?? 0) / 100;
  const fill = props.backgroundStart === props.backgroundEnd ? props.backgroundStart : {
    type: 'linearGradient' as const,
    colors: [props.backgroundStart, props.backgroundEnd],
    startPoint: { x: 0, y: 0 },
    endPoint: { x: 1, y: 1 },
  };
  const text = (size: number, weight: 'medium' | 'semibold' | 'bold' | 'heavy', lines = 1) =>
    [font({ size: size * fontScale, weight }), foregroundStyle(ink), lineLimit(lines), minimumScaleFactor(0.7)];

  return (
    <ZStack modifiers={[
      frame({ maxWidth: Infinity, maxHeight: Infinity }),
      containerBackground('#00000000', 'widget'), widgetURL('lunar-calendar:///'),
    ]}>
      <ZStack alignment="topTrailing" modifiers={[
        frame({ maxWidth: Infinity, maxHeight: Infinity }), background(fill), cornerRadius(12),
        scaleEffect({ x: frameWidth, y: frameHeight }), opacity(backgroundOpacity),
      ]}>
        {props.photoUri && (
          <>
            <Image uiImage={props.photoUri} modifiers={[resizable(), aspectRatio({ contentMode: 'fill' }),
              frame({ maxWidth: Infinity, maxHeight: Infinity }), clipped()]} />
            {!!props.photoOverlayOpacity && (
              <Rectangle modifiers={[foregroundStyle(fill), opacity(props.photoOverlayOpacity),
                frame({ maxWidth: Infinity, maxHeight: Infinity })]} />
            )}
          </>
        )}
        {props.decorated && (
          <>
            <Circle modifiers={[strokeBorder({ content: ink, shape: 'circle' }), frame({ width: 136, height: 136 }), opacity(0.16), offset({ x: 45, y: -48 })]} />
            <Circle modifiers={[foregroundStyle(ink), frame({ width: 93, height: 93 }), opacity(0.13), offset({ x: 23, y: -26 })]} />
            <Image systemName="moon" modifiers={[font({ size: 22 }), foregroundStyle(ink), opacity(0.3),
              rotationEffect(-17), offset({ x: -11, y: 9 })]} />
          </>
        )}
      </ZStack>
      <VStack spacing={3 * spacingScale} modifiers={[
        padding({ horizontal: compact ? 7 : 12, vertical: 6 }), scaleEffect(contentScale),
      ]}>
        <HStack alignment="center" spacing={(compact ? 4 : 9) * spacingScale}>
          <VStack spacing={1} modifiers={[frame({ maxWidth: Infinity })]}>
            <Text modifiers={text(compact ? 10 : 12, 'semibold')}>{props.solarMonth}</Text>
            <Text modifiers={text(compact ? 35 : 46, 'heavy')}>{props.solarDay}</Text>
            <Text modifiers={text(compact ? 12 : 16, 'bold')}>{props.weekday}</Text>
            <Text modifiers={text(compact ? 10 : 12, 'medium')}>{props.solarYear}</Text>
          </VStack>
          <Divider modifiers={[frame({ height: (compact ? 68 : 80) * spacingScale }), opacity(0.45)]} />
          <VStack spacing={(compact ? 1 : 3) * spacingScale} modifiers={[frame({ maxWidth: Infinity })]}>
            <Text modifiers={text(compact ? 10 : 11, 'semibold', compact || stackLunar ? 2 : 1)}>{lunarMonth}</Text>
            <Text modifiers={text(compact ? 23 : 27, 'heavy')}>{props.lunarDay}</Text>
            <Text modifiers={text(compact ? 10 : 12, 'semibold', compact || stackLunar ? 2 : 1)}>{lunarYear}</Text>
          </VStack>
        </HStack>
        <Text modifiers={text(compact ? 10 : 12, 'bold')}>{props.rating}</Text>
      </VStack>
    </ZStack>
  );
}

const initialProps: WidgetProps = {
  solarMonth: 'Dương lịch', solarDay: '—', weekday: '', solarYear: '',
  lunarMonth: 'Âm lịch', lunarDay: '—', lunarYear: '', compactLunarMonth: 'Âm lịch', compactLunarYear: '', stackedLunarMonth: 'Âm lịch', stackedLunarYear: '',
  rating: 'Mở Lịch Âm', decorated: true, transparency: 0, fontSize: 100,
  frameWidth: 100, frameHeight: 100, contentSize: 100,
  textColor: '#FFFFFF', backgroundStart: '#1742CD', backgroundEnd: '#235DE8', language: 'vi',
};

export const calendarWide = createWidget('LunarCalendarWidget', LunarWidget, initialProps);
export const calendarCompact = createWidget('LunarCompactCalendarWidget', LunarWidget, initialProps);
