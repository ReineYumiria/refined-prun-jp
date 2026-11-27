import Cookies from 'js-cookie';
import { userDataStore } from '@src/infrastructure/prun-api/data/user-data';
import { createTranslator, resolveExtensionLocale } from './create-translator';

export function getExtensionLocale() {
  return resolveExtensionLocale(userDataStore.preferredLocale, Cookies.get('pu-locale'));
}

export const t = createTranslator(getExtensionLocale);
