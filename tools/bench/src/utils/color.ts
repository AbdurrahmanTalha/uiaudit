const clampChannel = (value: number): number => Math.max(0, Math.min(255, value));

const toHex = (value: number): string => clampChannel(value).toString(16).padStart(2, '0');

export const nudgeHex = (hex: string, delta: number): string => {
  const red = Number.parseInt(hex.slice(1, 3), 16);
  const green = Number.parseInt(hex.slice(3, 5), 16);
  const blue = Number.parseInt(hex.slice(5, 7), 16);
  const nudgedRed = red + delta <= 255 ? red + delta : red - delta;

  return `#${toHex(nudgedRed)}${toHex(green)}${toHex(blue)}`;
};
