import { Circle, Divider, HStack, Image, Link, Rectangle, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  accessibilityLabel, aspectRatio, background, clipped, containerBackground, cornerRadius, fixedSize, font, foregroundStyle, frame, layoutPriority, lineLimit, minimumScaleFactor, offset,
  opacity, padding, resizable, rotationEffect, scaleEffect, strokeBorder, widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { WidgetProps } from './date';

function LunarWidget(props: WidgetProps, environment: WidgetEnvironment) {
  'widget';

  const agenda = props.variant === 'agenda';
  const english = props.language === 'en';
  const clock = props.variant === 'lunarClock';
  const horizontal = props.variant === 'todayHorizontal';
  const vertical = props.variant === 'todayVertical';
  const compact = environment.widgetFamily === 'systemSmall';
  const shape = horizontal ? frame({ width: 134, height: 68 })
    : vertical ? frame({ width: 70, height: 132 })
      : frame({ maxWidth: Infinity, maxHeight: Infinity });
  const lunarLabel = props.language === 'en' ? 'Lunar' : 'Âm lịch';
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
  const clockText = [font({ size: 43 * fontScale, weight: 'medium', design: 'monospaced' }), foregroundStyle(ink),
    lineLimit(1), minimumScaleFactor(0.7)];
  const clockStart = props.clockStart;
  const timerInterval = clockStart === undefined ? null : {
    lower: new Date(clockStart), upper: new Date(clockStart + 86_400_000),
  };

  return (
    <ZStack modifiers={[
      frame({ maxWidth: Infinity, maxHeight: Infinity }),
      containerBackground('#00000000', 'widget'), widgetURL(agenda ? 'lunar-calendar:///?widgetEventDay=agenda' : 'lunar-calendar:///'),
    ]}>
      <ZStack alignment="topTrailing" modifiers={[
        shape, background(fill), cornerRadius(12),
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
      {agenda ? (
        <VStack alignment="leading" spacing={5 * spacingScale} modifiers={[
          frame({ maxWidth: Infinity, alignment: 'leading' }), padding({ horizontal: 15, vertical: 7 }), scaleEffect(contentScale),
        ]}>
          <Text modifiers={text(15, 'heavy')}>{english ? 'Upcoming events' : 'Sự kiện sắp tới'}</Text>
          {props.agenda?.length ? props.agenda.map((item) => {
            const palette = props.agendaColorLabels ? item.calendarPalette : undefined;
            return (
              <Link key={`${item.date}:${item.id}`} destination={`lunar-calendar:///?widgetEventDay=${item.date}`}>
                <HStack spacing={4}>
                  {!palette && item.calendarMark && (
                    <Text modifiers={[...text(13, 'medium'), frame({ width: 14 * fontScale }), layoutPriority(1),
                      accessibilityLabel(item.calendarLabel)]}>{item.calendarMark}</Text>
                  )}
                  <Text modifiers={[...text(13, 'semibold'), ...(palette ? [
                    foregroundStyle(palette.text), padding({ horizontal: 4 }), background(palette.background), cornerRadius(4),
                    strokeBorder({ content: palette.border, shape: 'roundedRectangle', cornerRadius: 4, style: { lineWidth: 1 } }),
                    accessibilityLabel(`${item.title} · ${item.calendarLabel}`),
                  ] : [])]}>{item.title}</Text>
                  <Text modifiers={[...text(10, 'medium'), fixedSize({ horizontal: true, vertical: false }), layoutPriority(1)]}>
                    · {item.dateLabel ?? item.date.split('-').reverse().join('/')}
                  </Text>
                  <Spacer minLength={3} />
                  <Text modifiers={[...text(10, 'bold'), fixedSize({ horizontal: true, vertical: false }), layoutPriority(1)]}>{item.label}</Text>
                </HStack>
              </Link>
            );
          }) : (
            <Text modifiers={text(12, 'medium')}>{english ? 'No upcoming events' : 'Chưa có sự kiện sắp tới'}</Text>
          )}
        </VStack>
      ) : clock ? (
        <VStack spacing={2 * spacingScale} modifiers={[padding({ horizontal: 12, vertical: 6 }), scaleEffect(contentScale)]}>
          <HStack spacing={0}>
            {!!props.clockPrefix && <Text modifiers={clockText}>{props.clockPrefix}</Text>}
            {timerInterval
              ? <Text timerInterval={timerInterval} countsDown={false} modifiers={clockText} />
              : <Text modifiers={clockText}>—:—</Text>}
          </HStack>
          <Text modifiers={text(12, 'semibold')}>{props.solarDateLine}</Text>
          <Text modifiers={text(12, 'medium')}>{props.lunarDateLine}</Text>
          <Text modifiers={text(12, 'bold')}>{props.rating}</Text>
        </VStack>
      ) : horizontal ? (
        <HStack spacing={6 * spacingScale} modifiers={[frame({ width: 122 }), scaleEffect(contentScale)]}>
          <Text modifiers={text(31, 'heavy')}>{props.solarDay}</Text>
          <VStack alignment="leading" spacing={1}>
            <Text modifiers={text(11, 'bold')}>{props.weekday}</Text>
            <Text modifiers={text(10, 'medium')}>{props.shortLunarDate} {lunarLabel}</Text>
          </VStack>
        </HStack>
      ) : vertical ? (
        <VStack spacing={spacingScale} modifiers={[frame({ width: 62 }), scaleEffect(contentScale)]}>
          <Text modifiers={text(11, 'bold')}>{props.shortWeekday}</Text>
          <Text modifiers={text(33, 'heavy')}>{props.solarDay}</Text>
          <Text modifiers={text(10, 'medium')}>{props.shortSolarMonth}</Text>
          <Text modifiers={text(15, 'bold')}>{props.shortLunarDate}</Text>
          <Text modifiers={text(10, 'medium')}>{lunarLabel}</Text>
        </VStack>
      ) : (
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
      )}
    </ZStack>
  );
}

const initialProps: WidgetProps = {
  solarMonth: 'Dương lịch', solarDay: '—', weekday: '', solarYear: '',
  lunarMonth: 'Âm lịch', lunarDay: '—', lunarYear: '', compactLunarMonth: 'Âm lịch', compactLunarYear: '', stackedLunarMonth: 'Âm lịch', stackedLunarYear: '',
  shortWeekday: '', shortSolarMonth: '', shortLunarDate: '—', solarDateLine: '', lunarDateLine: '',
  rating: 'Mở Lịch Âm', decorated: true, transparency: 0, fontSize: 100,
  frameWidth: 100, frameHeight: 100, contentSize: 100,
  textColor: '#FFFFFF', backgroundStart: '#1742CD', backgroundEnd: '#235DE8', language: 'vi',
};

export const calendarWide = createWidget('LunarCalendarWidget', LunarWidget, initialProps);
export const calendarCompact = createWidget('LunarCompactCalendarWidget', LunarWidget, initialProps);

export const lunarClock = createWidget<WidgetProps>('LunarClockWidget', LunarWidget, { ...initialProps, variant: 'lunarClock' });
export const todayHorizontal = createWidget<WidgetProps>('TodayHorizontalWidget', LunarWidget, { ...initialProps, variant: 'todayHorizontal' });
export const todayVertical = createWidget<WidgetProps>('TodayVerticalWidget', LunarWidget, { ...initialProps, variant: 'todayVertical' });
export const agenda = createWidget<WidgetProps>('LunarAgendaWidget', LunarWidget, { ...initialProps, variant: 'agenda' });
