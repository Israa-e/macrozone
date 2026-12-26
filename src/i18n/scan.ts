import { keysOf, translateIn } from './catalog';
import type { Lang } from './languages';
import type { Messages, Vars } from './types';

export type { Lang };

/** Scanner UI strings (see `locales/*.ts`, namespace `scan`). Placeholders look like {name}. */
export type StringKey = keyof Messages['scan'];

export const translate = (lang: Lang, key: StringKey, vars?: Vars): string => translateIn('scan', lang, key, vars);

export const STRING_KEYS = keysOf('scan');
