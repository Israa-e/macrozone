import type en from './locales/en';

/** The shape every language file must have: exactly the English keys, every value a string. */
export type Messages = { [N in keyof typeof en]: Record<keyof (typeof en)[N], string> };
export type Namespace = keyof Messages;
export type Vars = Record<string, string | number>;
