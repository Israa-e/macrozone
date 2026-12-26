import { keysOf, translateIn } from './catalog';
import type { Lang } from './languages';
import type { Messages, Vars } from './types';
import type { MeasureKey } from '@/body/measurements';

/** Body-measurement strings (namespace `body`). Placeholders look like {name}. */
export type BodyKey = keyof Messages['body'];

export const translateBody = (lang: Lang, key: BodyKey, vars?: Vars): string => translateIn('body', lang, key, vars);

export const BODY_KEYS = keysOf('body');

export const measureName = (lang: Lang, key: MeasureKey): string => translateIn('body', lang, `m.${key}` as BodyKey);
