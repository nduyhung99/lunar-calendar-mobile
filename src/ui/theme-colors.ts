type RGB = [number, number, number];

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
