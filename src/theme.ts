import { Platform, useWindowDimensions } from 'react-native';

/**
 * Evergreen Staff design tokens.
 * A work tool: high contrast, big touch targets, one bright action colour so the next tap is obvious.
 */
export const colors = {
  pine: '#0B3D2E', // brand, headers
  pineDeep: '#06281E',
  action: '#12A36B', // the one thing to tap next
  actionDark: '#0C7F53',
  actionSoft: '#DFF5EA',
  lime: '#C9F26B', // highlights on dark surfaces
  bg: '#F4F6F3',
  surface: '#FFFFFF',
  sunken: '#EBEFEA',
  ink: '#0F1C17',
  inkSoft: '#3B4A43',
  muted: '#6E7C75',
  line: '#DFE5E0',
  amber: '#B86E00',
  amberSoft: '#FFF1D6',
  red: '#C03A2B',
  redSoft: '#FCE6E2',
  blue: '#2563A8',
  blueSoft: '#E2ECF8',
  violet: '#6447B5',
  violetSoft: '#ECE7FA',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 } as const;

export const fonts = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

export const type = {
  hero: { fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  title: { fontFamily: fonts.extrabold, fontSize: 21, lineHeight: 27, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.8, textTransform: 'uppercase' as const },
  mono: { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'ui-monospace, Menlo, monospace' }), fontSize: 14 },
} as const;

export const shadow = Platform.select({
  web: { boxShadow: '0 1px 2px rgba(6,40,30,0.06), 0 6px 18px rgba(6,40,30,0.07)' },
  default: { shadowColor: '#06281E', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
}) as object;

/** Pages never stretch wider than this, so a tablet or laptop still reads like the phone. */
export const maxWidth = 760;

/** From this width the app shows a side menu instead of the bottom bar. */
export const wideBreakpoint = 900;

export function useLayout() {
  const { width } = useWindowDimensions();
  const wide = width >= wideBreakpoint;
  // Home tiles: 2 across on phones, 3 on small tablets, 4 on wide screens.
  const tileColumns = width >= 1100 ? 4 : width >= 640 ? 3 : 2;
  return { width, wide, tileColumns };
}
