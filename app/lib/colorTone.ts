/** Whether dark text reads better than white on a CSS colour (hex, `rgb()` or `hsl()`). */
export function isLightColor(color: string): boolean {
  const numbers = (color.match(/[\d.]+/g) ?? []).map(Number);
  if (color.startsWith('hsl')) return (numbers[2] ?? 100) > 55;

  let rgb = numbers;
  if (color.startsWith('#')) {
    const hex = color.length < 6 ? color.replace(/[^#]/g, '$&$&') : color;
    rgb = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  }
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  // The point where white and near-black text have the same contrast.
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18;
}
