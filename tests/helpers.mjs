import { pathToFileURL } from 'node:url';
import path from 'node:path';

/** Loads a transpiled module from src, e.g. load('health/calc'). */
export const load = (name) => import(pathToFileURL(path.join(process.env.MZ_BUILD, name + '.mjs')).href);
export const store = async () => (await import(pathToFileURL(path.join(process.env.MZ_BUILD, '_stubs/async-storage.mjs')).href)).default;
