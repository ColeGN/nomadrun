import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { mn } from '@/lib/mn';

export type Language = 'mn' | 'en';
type Values = readonly (string | number)[];
export type Translate = (text: string, values?: Values) => string;

const LANGUAGE_KEY = 'nomadrun:language';

const fill = (text: string, values: Values) =>
  text.replace(/\{(\d+)\}/g, (_, i) => String(values[Number(i)] ?? ''));

/** The English text is the key. A `|note` at the end only tells apart two meanings of one word. */
const english: Translate = (text, values = []) => fill(text.replace(/\|\w+$/, ''), values);

const mongolian: Translate = (text, values = []) => {
  if (mn[text]) return fill(mn[text], values);
  // Text saved with its numbers already in it, like "Best 5 km road loop".
  const numbers: string[] = [];
  const pattern = text.replace(/\d+(?:\.\d+)?/g, (n) => `{${numbers.push(n) - 1}}`);
  return mn[pattern] && !values.length ? fill(mn[pattern], numbers) : english(text, values);
};

const TRANSLATE: Record<Language, Translate> = { en: english, mn: mongolian };

function deviceLanguage(): Language {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale.startsWith('mn') ? 'mn' : 'en';
  } catch {
    return 'en';
  }
}

type LanguageState = {
  language: Language;
  hydrate: () => Promise<void>;
  setLanguage: (language: Language) => void;
};

export const useLanguageStore = create<LanguageState>((set) => ({
  language: deviceLanguage(),
  hydrate: async () => {
    try {
      const saved = await AsyncStorage.getItem(LANGUAGE_KEY);
      if (saved === 'mn' || saved === 'en') set({ language: saved });
    } catch (e) {
      console.warn('NomadRun could not read the saved language', e);
    }
  },
  setLanguage: (language) => {
    set({ language });
    AsyncStorage.setItem(LANGUAGE_KEY, language).catch((e) =>
      console.warn('NomadRun could not save the language', e),
    );
  },
}));

/** Translator for components. They redraw when the language changes. */
export const useT = () => TRANSLATE[useLanguageStore((s) => s.language)];

/** Translator for code outside components. */
export const translate: Translate = (text, values) =>
  TRANSLATE[useLanguageStore.getState().language](text, values);
