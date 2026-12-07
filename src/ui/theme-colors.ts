type RGB = [number, number, number];

export const eventPalettes = {
  dark: {
    solar: { background: '#163B3F', border: '#39777B', text: '#A7E9E4' },
    lunar: { background: '#49331D', border: '#90663B', text: '#FFDBA6' },
  },
  light: {
    solar: { background: '#DCF6F3', border: '#82C7C4', text: '#07565A' },
    lunar: { background: '#FFF0D9', border: '#E3B16D', text: '#79430B' },
  },
};

export function normalizeHex(value: string) {
  const raw = value.trim().replace(/^#/, '').toUpperCase();
  if (/^[0-9A-F]{3}$/.test(raw)) return '#' + [...raw].map((digit) => digit.repeat(2)).join('');
  return /^[0-9A-F]{6}$/.test(raw) ? '#' + raw : null;
}

function rgb(hex: string): RGB {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)) as RGB;
}

function blend(from: string, to: string, amount: number) {
  const target = rgb(to);
  return '#' + rgb(from).map((channel, index) =>
    Math.round(channel + (target[index] - channel) * amount).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function luminance(hex: string) {
  const channels = rgb(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(a: string, b: string) {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function withContrast(from: string, toward: string, backgrounds: string[], minimum = 4.5) {
  for (let step = 0; step <= 20; step++) {
    const candidate = blend(from, toward, step / 20);
    if (backgrounds.every((background) => contrastRatio(candidate, background) >= minimum)) return candidate;
  }
  return toward;
}

export function customPalette(hex: string) {
  const soft = blend('#F3F6FC', hex, 0.12);
  const darkSoft = blend('#242A3D', hex, 0.18);
  const main = withContrast(hex, '#000000', [soft, '#F3F6FC', '#FFFFFF']);
  const solidBase = withContrast(main, '#000000', ['#FFFFFF'], 5);
  const solid = withContrast(solidBase, '#FFFFFF', ['#1B2436'], 1.7);
  return {
    main,
    solid,
    dark: withContrast(hex, '#FFFFFF', [darkSoft, '#222C40', '#1B2436']),
    first: blend(solid, '#000000', 0.2),
    last: solid,
    soft,
    darkSoft,
  };
}

export type Hsv = { hue: number; saturation: number; value: number };

export function hexToHsv(hex: string): Hsv {
  const [red, green, blue] = rgb(hex).map((channel) => channel / 255);
  const value = Math.max(red, green, blue);
  const delta = value - Math.min(red, green, blue);
  if (delta === 0) return { hue: 0, saturation: 0, value };
  const sector = value === red ? (green - blue) / delta :
    value === green ? (blue - red) / delta + 2 : (red - green) / delta + 4;
  return { hue: (sector * 60 + 360) % 360, saturation: delta / value, value };
}

export function hsvToHex({ hue, saturation, value }: Hsv) {
  const sector = hue / 60;
  const chroma = value * saturation;
  const mixed = chroma * (1 - Math.abs(sector % 2 - 1));
  const fromBlack = value - chroma;
  const wheel = [[chroma, mixed, 0], [mixed, chroma, 0], [0, chroma, mixed],
    [0, mixed, chroma], [mixed, 0, chroma], [chroma, 0, mixed]];
  return '#' + wheel[Math.floor(sector) % 6].map((channel) =>
    Math.round((channel + fromBlack) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function coloredSurfaces(shade: { first: string; last: string; main: string; solid?: string }, sample?: string | null) {
  const darkInk = '#16223C';
  const brightStart = sample ? blend(sample, '#000000', 0.08) : '';
  const bright = sample && contrastRatio(darkInk, brightStart) >= 5.4
    ? { solid: sample, gradient: [brightStart, blend(sample, '#FFFFFF', 0.18)] as const, ink: darkInk }
    : null;
  return bright ?? { solid: shade.solid ?? shade.main, gradient: [shade.first, shade.last] as const, ink: '#FFFFFF' };
}
