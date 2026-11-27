import { t } from '@src/infrastructure/i18n';
import {
  createTranslator,
  resolveExtensionLocale,
} from '@src/infrastructure/i18n/create-translator';
import { settingsText } from '@src/infrastructure/i18n/settings-text';

export interface CommandDescriptionSource {
  description: string;
  descriptionKey?: string;
}

const japanese = createTranslator(() => 'ja');

export function commandDescription(source: CommandDescriptionSource, locale?: string) {
  if (!source.descriptionKey) {
    return settingsText(source.description, locale);
  }
  if (locale !== undefined) {
    return resolveExtensionLocale(locale) === 'ja'
      ? japanese(source.descriptionKey, source.description)
      : source.description;
  }
  return t(source.descriptionKey, source.description);
}
