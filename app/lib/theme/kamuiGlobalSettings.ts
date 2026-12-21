/**
 * Global Theme Editor settings → CSS custom properties and `<html>` data attributes.
 *
 * Every value here has a default equal to the hard-coded Kamui design. Only
 * settings that DIFFER from their default produce CSS or attributes, so a store
 * with nothing configured renders byte-for-byte the original theme.
 *
 * The matching rules live in `app/styles/04-components/kamui-settings.scss`.
 */
import {
  getSetting,
  readBool,
  readChoice,
  readColor,
  readNumber,
  readUrl,
  type SettingsRecord,
} from './settingsValue';

export const FONT_SCALES = { sm: 0.9375, md: 1, lg: 1.0625, xl: 1.125 } as const;
export const HEADING_SCALES = { sm: 0.9, md: 1, lg: 1.12 } as const;
export const SECTION_SPACING = ['compact', 'default', 'relaxed'] as const;
export const SHADOW_LEVELS = ['none', 'soft', 'medium', 'strong'] as const;
export const BORDER_STYLES = ['none', 'subtle', 'strong'] as const;
export const BUTTON_SHAPES = ['pill', 'rounded', 'square'] as const;
export const BG_STYLES = ['kamui', 'gradient', 'solid'] as const;
export const HEADING_WEIGHTS = ['700', '800', '900'] as const;
export const MOBILE_GUTTERS = { narrow: 10, default: 14, wide: 20 } as const;

/** The Kamui design's own values — the defaults every setting falls back to. */
export const KAMUI_GLOBAL_DEFAULTS = {
  primary: '#b91c1c',
  primaryBright: '#dc2626',
  secondary: '#111827',
  muted: '#475569',
  surface: '#f6f7fa',
  darkPrimary: '#e23b49',
  darkBg: '#18161b',
  darkSurface: '#242027',
  darkText: '#f6edef',
  darkMuted: '#b8adb7',
  darkBorder: '#3c333e',
  bgStyle: 'kamui' as (typeof BG_STYLES)[number],
  bgLightStart: '#ffffff',
  bgLightEnd: '#fcf7f8',
  bgDarkStart: '#18161b',
  bgDarkEnd: '#1e1b22',
  bgGlow: true,
  fontScale: 'md' as keyof typeof FONT_SCALES,
  headingScale: 'md' as keyof typeof HEADING_SCALES,
  headingWeight: '900' as (typeof HEADING_WEIGHTS)[number],
  radius: 26,
  buttonShape: 'pill' as (typeof BUTTON_SHAPES)[number],
  borderStyle: 'subtle' as (typeof BORDER_STYLES)[number],
  shadow: 'soft' as (typeof SHADOW_LEVELS)[number],
  containerWidth: 1280,
  sectionSpacing: 'default' as (typeof SECTION_SPACING)[number],
  mobileGutter: 'default' as keyof typeof MOBILE_GUTTERS,
  scrollProgress: true,
  parallax: true,
  reveal: true,
  hoverEffects: true,
  favicon: '',
};

export type KamuiGlobalSettings = typeof KAMUI_GLOBAL_DEFAULTS;

export function resolveKamuiGlobalSettings(settings: SettingsRecord): KamuiGlobalSettings {
  const d = KAMUI_GLOBAL_DEFAULTS;
  const s = (id: string) => getSetting(settings, id);
  return {
    primary: readColor(s('kamui_primary_color'), d.primary),
    primaryBright: readColor(s('kamui_primary_bright_color'), d.primaryBright),
    secondary: readColor(s('kamui_secondary_color'), d.secondary),
    muted: readColor(s('kamui_muted_text_color'), d.muted),
    surface: readColor(s('kamui_surface_color'), d.surface),
    darkPrimary: readColor(s('kamui_dark_primary_color'), d.darkPrimary),
    darkBg: readColor(s('kamui_dark_bg_color'), d.darkBg),
    darkSurface: readColor(s('kamui_dark_surface_color'), d.darkSurface),
    darkText: readColor(s('kamui_dark_text_color'), d.darkText),
    darkMuted: readColor(s('kamui_dark_muted_text_color'), d.darkMuted),
    darkBorder: readColor(s('kamui_dark_border_color'), d.darkBorder),
    bgStyle: readChoice(s('kamui_bg_style'), BG_STYLES, d.bgStyle),
    bgLightStart: readColor(s('kamui_bg_light_start'), d.bgLightStart),
    bgLightEnd: readColor(s('kamui_bg_light_end'), d.bgLightEnd),
    bgDarkStart: readColor(s('kamui_bg_dark_start'), d.bgDarkStart),
    bgDarkEnd: readColor(s('kamui_bg_dark_end'), d.bgDarkEnd),
    bgGlow: readBool(s('kamui_bg_glow'), d.bgGlow),
    fontScale: readChoice(
      s('kamui_font_scale'),
      Object.keys(FONT_SCALES) as (keyof typeof FONT_SCALES)[],
      d.fontScale
    ),
    headingScale: readChoice(
      s('kamui_heading_scale'),
      Object.keys(HEADING_SCALES) as (keyof typeof HEADING_SCALES)[],
      d.headingScale
    ),
    headingWeight: readChoice(s('kamui_heading_weight'), HEADING_WEIGHTS, d.headingWeight),
    radius: Math.round(readNumber(s('kamui_radius'), d.radius, 0, 48)),
    buttonShape: readChoice(s('kamui_button_shape'), BUTTON_SHAPES, d.buttonShape),
    borderStyle: readChoice(s('kamui_border_style'), BORDER_STYLES, d.borderStyle),
    shadow: readChoice(s('kamui_shadow_level'), SHADOW_LEVELS, d.shadow),
    containerWidth: Math.round(readNumber(s('kamui_container_width'), d.containerWidth, 960, 1920)),
    sectionSpacing: readChoice(s('kamui_section_spacing'), SECTION_SPACING, d.sectionSpacing),
    mobileGutter: readChoice(
      s('kamui_mobile_gutter'),
      Object.keys(MOBILE_GUTTERS) as (keyof typeof MOBILE_GUTTERS)[],
      d.mobileGutter
    ),
    scrollProgress: readBool(s('kamui_scroll_progress'), d.scrollProgress),
    parallax: readBool(s('kamui_motion_parallax'), d.parallax),
    reveal: readBool(s('kamui_motion_reveal'), d.reveal),
    hoverEffects: readBool(s('kamui_motion_hover'), d.hoverEffects),
    favicon: readUrl(s('kamui_favicon'), d.favicon),
  };
}

const SHADOWS: Record<(typeof SHADOW_LEVELS)[number], { light: [string, string]; dark: [string, string] } | null> = {
  soft: null,
  none: { light: ['none', 'none'], dark: ['none', 'none'] },
  medium: {
    light: [
      '0 18px 44px -20px rgba(15, 23, 42, 0.26), 0 6px 16px -8px rgba(15, 23, 42, 0.1)',
      '0 30px 60px -22px rgba(185, 28, 28, 0.3), 0 12px 26px -10px rgba(15, 23, 42, 0.14)',
    ],
    dark: [
      '0 22px 48px -20px rgba(0, 0, 0, 0.75), 0 6px 18px -6px rgba(0, 0, 0, 0.55)',
      '0 30px 62px -22px rgba(226, 59, 73, 0.4), 0 12px 28px -10px rgba(0, 0, 0, 0.7)',
    ],
  },
  strong: {
    light: [
      '0 24px 56px -18px rgba(15, 23, 42, 0.36), 0 10px 22px -10px rgba(15, 23, 42, 0.16)',
      '0 36px 70px -20px rgba(185, 28, 28, 0.38), 0 16px 32px -12px rgba(15, 23, 42, 0.2)',
    ],
    dark: [
      '0 28px 60px -18px rgba(0, 0, 0, 0.85), 0 10px 24px -8px rgba(0, 0, 0, 0.65)',
      '0 36px 72px -20px rgba(226, 59, 73, 0.48), 0 16px 34px -12px rgba(0, 0, 0, 0.8)',
    ],
  },
};

const decl = (vars: Record<string, string>) =>
  Object.entries(vars)
    .map(([k, v]) => `${k}:${v};`)
    .join('');

/**
 * CSS text for the settings that differ from the Kamui defaults (empty string
 * when nothing is customised). Colours were validated by `readColor`, so they
 * are safe to interpolate.
 */
export function buildKamuiGlobalCss(s: KamuiGlobalSettings): string {
  const d = KAMUI_GLOBAL_DEFAULTS;
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  const rules: string[] = [];

  if (s.primary !== d.primary) {
    light['--kamui-crimson'] = s.primary;
    light['--color-primary'] = s.primary;
    light['--color-primary-dark'] = `color-mix(in srgb, ${s.primary} 83%, #000)`;
    light['--kamui-crimson-soft'] = `color-mix(in srgb, ${s.primary} 8%, transparent)`;
  }
  if (s.primaryBright !== d.primaryBright) {
    light['--kamui-crimson-bright'] = s.primaryBright;
    light['--color-primary-light'] = s.primaryBright;
  }
  if (s.secondary !== d.secondary) light['--kamui-charcoal'] = s.secondary;
  if (s.muted !== d.muted) light['--kamui-slate'] = s.muted;
  if (s.surface !== d.surface) light['--kamui-pearl'] = s.surface;

  if (s.darkPrimary !== d.darkPrimary) {
    Object.assign(dark, {
      '--kamui-dark-crimson': s.darkPrimary,
      '--kamui-crimson': s.darkPrimary,
      '--color-primary': s.darkPrimary,
      '--color-primary-light': `color-mix(in srgb, ${s.darkPrimary} 88%, #fff)`,
      '--color-primary-dark': `color-mix(in srgb, ${s.darkPrimary} 80%, #000)`,
      '--kamui-crimson-bright': `color-mix(in srgb, ${s.darkPrimary} 88%, #fff)`,
      '--kamui-crimson-soft': `color-mix(in srgb, ${s.darkPrimary} 16%, transparent)`,
    });
  }
  if (s.darkBg !== d.darkBg) dark['--kamui-dark-bg'] = s.darkBg;
  if (s.darkSurface !== d.darkSurface) dark['--kamui-dark-surface'] = s.darkSurface;
  if (s.darkText !== d.darkText) {
    Object.assign(dark, {
      '--kamui-dark-text': s.darkText,
      '--kamui-charcoal': s.darkText,
      '--color-text': s.darkText,
    });
  }
  if (s.darkMuted !== d.darkMuted) {
    dark['--kamui-dark-text-muted'] = s.darkMuted;
    dark['--kamui-slate'] = s.darkMuted;
  }
  if (s.darkBorder !== d.darkBorder) {
    dark['--kamui-dark-border'] = s.darkBorder;
    dark['--kamui-silver-light'] = s.darkBorder;
  }

  if (s.radius !== d.radius) {
    light['--kamui-radius-xl'] = `${s.radius}px`;
    light['--kamui-radius-lg'] = `${Math.max(0, s.radius - 4)}px`;
  }
  if (s.containerWidth !== d.containerWidth) {
    light['--kamui-container-max'] = `${s.containerWidth}px`;
  }
  if (s.mobileGutter !== d.mobileGutter) {
    light['--kamui-mobile-gutter'] = `${MOBILE_GUTTERS[s.mobileGutter]}px`;
  }
  if (s.headingScale !== d.headingScale) {
    light['--kamui-heading-scale'] = String(HEADING_SCALES[s.headingScale]);
  }
  if (s.fontScale !== d.fontScale) {
    const scale = FONT_SCALES[s.fontScale];
    rules.push(`html{font-size:${scale * 100}%}body{font-size:${(15 * scale).toFixed(2)}px}`);
  }

  const shadow = SHADOWS[s.shadow];
  if (shadow) {
    light['--kamui-shadow-soft'] = shadow.light[0];
    light['--kamui-shadow-hover'] = shadow.light[1];
    dark['--kamui-shadow-soft'] = shadow.dark[0];
    dark['--kamui-shadow-hover'] = shadow.dark[1];
  }

  if (s.bgStyle !== 'kamui') {
    const lightBg =
      s.bgStyle === 'solid'
        ? s.bgLightStart
        : `linear-gradient(180deg, ${s.bgLightStart} 0%, ${s.bgLightEnd} 100%)`;
    const darkBg =
      s.bgStyle === 'solid'
        ? s.bgDarkStart
        : `linear-gradient(180deg, ${s.bgDarkStart} 0%, ${s.bgDarkEnd} 100%)`;
    rules.push(
      `html:not([data-kamui-theme='dark']) body,html:not([data-kamui-theme='dark']) .app-inner{background:${lightBg} !important;}`,
      `html[data-kamui-theme='dark'] body,html[data-kamui-theme='dark'] .app-inner{background:${darkBg} !important;}`
    );
  } else if (!s.bgGlow) {
    rules.push(
      `html:not([data-kamui-theme='dark']) body,html:not([data-kamui-theme='dark']) .app-inner{background:linear-gradient(180deg, #ffffff 0%, #f6f7fa 26%, #faf2f3 52%, #f4f5f9 78%, #fcf7f8 100%) !important;}`,
      `html[data-kamui-theme='dark'] body,html[data-kamui-theme='dark'] .app-inner{background:linear-gradient(180deg, #18161b 0%, #1c1920 30%, #1e1b22 58%, #1a171e 82%, #18161b 100%) !important;}`
    );
  }

  const out: string[] = [];
  if (Object.keys(light).length) out.push(`:root{${decl(light)}}`);
  if (Object.keys(dark).length) out.push(`html[data-kamui-theme='dark']{${decl(dark)}}`);
  return [...out, ...rules].join('');
}

/** `<html>` data attributes for setting-driven rules in kamui-settings.scss (defaults omitted). */
export function kamuiGlobalHtmlAttributes(s: KamuiGlobalSettings): Record<string, string> {
  const d = KAMUI_GLOBAL_DEFAULTS;
  const attrs: Record<string, string> = {};
  if (s.headingScale !== d.headingScale) attrs['data-kamui-heading-scale'] = s.headingScale;
  if (s.headingWeight !== d.headingWeight) attrs['data-kamui-heading-weight'] = s.headingWeight;
  if (s.buttonShape !== d.buttonShape) attrs['data-kamui-buttons'] = s.buttonShape;
  if (s.borderStyle !== d.borderStyle) attrs['data-kamui-borders'] = s.borderStyle;
  if (s.sectionSpacing !== d.sectionSpacing) attrs['data-kamui-spacing'] = s.sectionSpacing;
  if (s.mobileGutter !== d.mobileGutter) attrs['data-kamui-gutter'] = s.mobileGutter;
  if (!s.scrollProgress) attrs['data-kamui-scroll-progress'] = 'off';
  if (!s.parallax) attrs['data-kamui-parallax'] = 'off';
  if (!s.reveal) attrs['data-kamui-reveal'] = 'off';
  if (!s.hoverEffects) attrs['data-kamui-hover'] = 'off';
  return attrs;
}
