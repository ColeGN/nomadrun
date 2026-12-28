/** Fonts of the NomadRun story card design. Each file is its own family, so do not add fontWeight. */
export const FONT_FILES = {
  Anton: require('@/assets/fonts/Anton-Regular.ttf'),
  'Onest-SemiBold': require('@/assets/fonts/Onest-SemiBold.ttf'),
  'Onest-Bold': require('@/assets/fonts/Onest-Bold.ttf'),
  'Onest-ExtraBold': require('@/assets/fonts/Onest-ExtraBold.ttf'),
  'Onest-Black': require('@/assets/fonts/Onest-Black.ttf'),
  'Unbounded-ExtraBold': require('@/assets/fonts/Unbounded-ExtraBold.ttf'),
};

export const fonts = {
  /** Has no Cyrillic letters: numbers and "KM" only. */
  number: 'Anton',
  semibold: 'Onest-SemiBold',
  bold: 'Onest-Bold',
  extrabold: 'Onest-ExtraBold',
  black: 'Onest-Black',
  wordmark: 'Unbounded-ExtraBold',
} as const satisfies Record<string, keyof typeof FONT_FILES>;
