import { describe, it, expect } from 'vitest';
import {
  readBool,
  readChoice,
  readCollection,
  readColor,
  readIds,
  readNumber,
  readText,
  readUrl,
} from '../../app/lib/theme/settingsValue';
import {
  buildKamuiGlobalCss,
  kamuiGlobalHtmlAttributes,
  resolveKamuiGlobalSettings,
} from '../../app/lib/theme/kamuiGlobalSettings';
import {
  carouselSizing,
  readImageSet,
  resolveThemedImage,
} from '../../app/components/home/kamui/kamuiBlockOptions';

describe('settings readers', () => {
  it('reads dropdown values in every shape Salla sends', () => {
    const allowed = ['a', 'b'] as const;
    expect(readChoice('b', allowed, 'a')).toBe('b');
    expect(readChoice({ value: 'b' }, allowed, 'a')).toBe('b');
    expect(readChoice([{ value: 'b', label: 'B' }], allowed, 'a')).toBe('b');
    expect(readChoice('zzz', allowed, 'a')).toBe('a');
    expect(readChoice(undefined, allowed, 'a')).toBe('a');
  });

  it('reads multilanguage text and falls back when empty', () => {
    expect(readText({ ar: 'نص', en: 'text' }, 'x', 'en')).toBe('text');
    expect(readText({ ar: 'نص', en: '' }, 'x', 'en')).toBe('نص');
    expect(readText('   ', 'x')).toBe('x');
  });

  it('keeps switches on until they are turned off', () => {
    expect(readBool(undefined, true)).toBe(true);
    expect(readBool(false, true)).toBe(false);
    expect(readBool('0', true)).toBe(false);
    expect(readBool('1', false)).toBe(true);
  });

  it('clamps numbers', () => {
    expect(readNumber('70', 26, 0, 48)).toBe(48);
    expect(readNumber('', 26, 0, 48)).toBe(26);
    expect(readNumber('abc', 26)).toBe(26);
  });

  it('only accepts real colours (safe to put into CSS)', () => {
    expect(readColor('#B91C1C', '#000')).toBe('#B91C1C');
    expect(readColor('rgb(1, 2, 3)', '#000')).toBe('rgb(1, 2, 3)');
    expect(readColor('red;} body{display:none', '#000')).toBe('#000');
  });

  it('rejects unsafe link schemes and normalises bare paths', () => {
    expect(readUrl('javascript:alert(1)', '/products')).toBe('/products');
    expect(readUrl('https://wa.me/1')).toBe('https://wa.me/1');
    expect(readUrl('products?offers=1')).toBe('/products?offers=1');
    expect(readUrl('mailto:a@b.c')).toBe('mailto:a@b.c');
  });

  it('reads picker ids and collection items', () => {
    expect(readIds([{ value: 12 }, '7', 'x'])).toEqual([12, 7]);
    expect(readIds({ source_value: [3] })).toEqual([3]);
    expect(readCollection([{ 'cards.image': 'a.webp', 'cards.url': '/x' }])).toEqual([
      { image: 'a.webp', url: '/x' },
    ]);
  });
});

describe('global Kamui settings', () => {
  it('changes nothing while every setting is at its default', () => {
    const s = resolveKamuiGlobalSettings({});
    expect(buildKamuiGlobalCss(s)).toBe('');
    expect(kamuiGlobalHtmlAttributes(s)).toEqual({});
  });

  it('saving the default values explicitly still changes nothing', () => {
    const s = resolveKamuiGlobalSettings({
      kamui_primary_color: '#b91c1c',
      kamui_radius: 26,
      kamui_button_shape: 'pill',
      kamui_section_spacing: [{ value: 'default' }],
      kamui_motion_reveal: true,
    });
    expect(buildKamuiGlobalCss(s)).toBe('');
    expect(kamuiGlobalHtmlAttributes(s)).toEqual({});
  });

  it('emits CSS variables and attributes for customised values', () => {
    const s = resolveKamuiGlobalSettings({
      kamui_primary_color: '#0f766e',
      kamui_radius: 12,
      kamui_container_width: 1440,
      kamui_button_shape: 'square',
      kamui_motion_reveal: false,
    });
    const css = buildKamuiGlobalCss(s);
    expect(css).toContain('#0f766e');
    expect(css).toContain('--kamui-radius-xl');
    expect(css).toContain('1440px');
    const attrs = kamuiGlobalHtmlAttributes(s);
    expect(attrs['data-kamui-buttons']).toBe('square');
    expect(attrs['data-kamui-reveal']).toBe('off');
  });

  it('ignores an invalid colour instead of writing it into the page', () => {
    const s = resolveKamuiGlobalSettings({ kamui_primary_color: '</style><script>' });
    expect(buildKamuiGlobalCss(s)).not.toContain('<');
  });
});

describe('block image variants', () => {
  const builtIn = { desktop: '/hero.webp', mobile: '/hero-m.webp' };
  const set = readImageSet(
    { image: '/l.webp', image_dark: '', mobile_image: '/ml.webp', mobile_image_dark: '' },
    { light: 'image', dark: 'image_dark', mobileLight: 'mobile_image', mobileDark: 'mobile_image_dark' }
  );

  it('uses the light uploads in light mode', () => {
    expect(resolveThemedImage(set, false, builtIn)).toEqual({
      desktop: '/l.webp',
      mobile: '/ml.webp',
      usesDarkArt: false,
    });
  });

  it('falls back from missing dark uploads to the light ones', () => {
    expect(resolveThemedImage(set, true, builtIn)).toEqual({
      desktop: '/l.webp',
      mobile: '/ml.webp',
      usesDarkArt: false,
    });
  });

  it('falls back to the built-in Kamui artwork when nothing is uploaded', () => {
    const empty = { light: '', dark: '', mobileLight: '', mobileDark: '' };
    expect(resolveThemedImage(empty, true, builtIn).desktop).toBe('/hero.webp');
    expect(resolveThemedImage(empty, false, builtIn).mobile).toBe('/hero-m.webp');
  });

  it('prefers dark uploads in dark mode', () => {
    const full = { light: '/l', dark: '/d', mobileLight: '/ml', mobileDark: '/md' };
    expect(resolveThemedImage(full, true)).toEqual({ desktop: '/d', mobile: '/md', usesDarkArt: true });
  });

  it('treats the same file in a dark slot as light artwork (keeps dark hero text)', () => {
    const same = { light: '/a.png', dark: '/a.png', mobileLight: '/a.png', mobileDark: '/a.png' };
    expect(resolveThemedImage(same, true).usesDarkArt).toBe(false);
    const ownMobileDark = { light: '/a.png', dark: '/a.png', mobileLight: '/a.png', mobileDark: '/b.png' };
    expect(resolveThemedImage(ownMobileDark, true).usesDarkArt).toBe(true);
  });
});

describe('carousel sizing', () => {
  it('adds nothing at the defaults', () => {
    expect(carouselSizing({ items_desktop: 'default', gap: 'default' })).toEqual({
      attrs: {},
      style: {},
      sized: false,
    });
  });

  it('maps item counts, gap and ratio to attributes and variables', () => {
    const r = carouselSizing({ items_desktop: '5', items_mobile: [{ value: '1.5' }], gap: 'wide', item_ratio: '1-1' });
    expect(r.sized).toBe(true);
    expect(r.attrs).toMatchObject({ 'data-items-d': '5', 'data-items-m': '1.5', 'data-gap': '', 'data-ratio': '' });
    expect(r.style).toMatchObject({
      '--kamui-items-d': '5',
      '--kamui-item-gap': '28px',
      '--kamui-item-ratio': '1 / 1',
    });
  });
});
