// Generates the files settings.json, translations.json and translation_progress.json, stored in src/genfiles
import '@/server/init';

import fs from 'fs';
import child_process from 'child_process';
import path from 'path';
import * as constants from '../common/constants';

function mkdirQuietly(path: string) {
  if (!fs.existsSync(path)) {
    fs.mkdirSync(path);
  }
}

function readdir(path: string, predicate: (dirent: string) => boolean) {
  const entries = fs.readdirSync(path);
  return entries.filter(predicate);
}

type Translation = {[lang: string]: string}

/**
 * Reads all the translations in src/locales, and returns a data structure of this
 * structure:
 *
 * {
 *   'Hello' : {
 *     'es': 'Hola',
 *     'de': 'Guten Tag',
 *   },
 * },
 */

function getAllTranslations(): {[phrase: string]: Translation} {
  const translationsPath = path.resolve('src/locales');
  const translations: {[phrase: string]: Translation} = {};
  const duplicates: Array<{lang: string, phrase: string}> = [];

  const languageDirectories = readdir(
    translationsPath,
    (dirent) => dirent.length === 2 && fs.statSync(path.join(translationsPath, dirent)).isDirectory(),
  );

  for (const lang of languageDirectories) {
    const translationDir = path.resolve(path.join(translationsPath, lang));
    const languageFiles = readdir(
      translationDir,
      (dirent) => dirent.endsWith('.json'),
    );

    for (const file of languageFiles) {
      const filename = path.join(translationDir, file);
      try {
        const content = fs.readFileSync(filename, 'utf8');
        const json = JSON.parse(content);

        for (const phrase of Object.keys(json)) {
          if (translations[phrase] === undefined) {
            translations[phrase] = {};
          }
          if (translations[phrase][lang] !== undefined) {
            duplicates.push({lang, phrase});
            continue;
          }
          const translated = json[phrase];
          if (translated.trim() === phrase.trim()) {
            throw new Error('Do not repeat a translation with its own text: ' + phrase);
          }
          if (translated.trim().length !== 0) {
            translations[phrase][lang] = translated;
          }
        }
      } catch (e) {
        throw new Error(`While parsing ${filename}`, {cause: e});
      }
    }
  }

  if (duplicates.length > 0) {
    for (const {lang, phrase} of duplicates) {
      console.error(`${lang}: Repeated translation for [${phrase}]`);
    }
    const msg = `Found ${duplicates.length} duplicate translation(s)`;
    if (!process.argv.includes('--allow-duplicates')) {
      throw new Error(msg);
    } else {
      console.error(msg);
    }
  }

  return translations;
}

function getBuildMetadata(): {head: string, date: string} {
  // assumes SOURCE_VERSION is git hash
  if (process.env.SOURCE_VERSION) {
    return {
      head: process.env.SOURCE_VERSION.substring(0, 7),
      date: new Date().toUTCString().replace(/ \(.+\)/, ''),
    };
  }
  try {
    const output = child_process.execSync(`git log -1 --pretty=format:"%h %cD"`).toString();
    const [head, ...rest] = output.split(' ');
    return {head, date: rest.join(' ')};
  } catch (error) {
    console.error('unable to generate app version', error);
    return {head: 'n/a', date: 'n/a'};
  }
}

function writeBuildMetadata() {
  function getEnv(ev: string, dv: number) {
    return process.env[ev] ? Number(process.env[ev]): dv;
  }

  const buildmetadata = getBuildMetadata();
  const settings = {
    head: buildmetadata.head,
    builtAt: buildmetadata.date,
    waitingForTimeout: getEnv('WAITING_FOR_TIMEOUT', constants.DEFAULT_WAITING_FOR_TIMEOUT),
    logLength: getEnv('LOG_LENGTH', constants.DEFAULT_LOG_LENGTH),
  };
  fs.writeFileSync('src/genfiles/settings.json', JSON.stringify(settings));
}

/**
 * Generate translation files in `/assets/locales/*.json` to load them async by the client
 */
function generateTranslations() {
  const localesDir = path.join(process.cwd(), 'src/locales');
  const destinationPath = path.join(process.cwd(), 'assets/locales');

  mkdirQuietly(destinationPath);

  const localesCodes = fs.readdirSync(localesDir).filter(
    (entry) => fs.statSync(path.join(localesDir, entry)).isDirectory(),
  );
  localesCodes.forEach((localeCode) => {
    const localeDir = path.join(localesDir, localeCode);
    const localeFiles = fs.readdirSync(localeDir).filter((dirent) => dirent.endsWith('.json'));

    const localeObject = localeFiles.reduce((localeObject, localeFile) => {
      const filePath = path.join(localeDir, localeFile);
      Object.assign(localeObject, require(filePath));
      return localeObject;
    }, {});

    const destinationFile = path.join(destinationPath, `${localeCode}.json`);
    fs.writeFileSync(destinationFile, JSON.stringify(localeObject));
  });
}

function getDeprecatedPhrases(): Set<string> {
  const phrases = new Set<string>();
  for (const lang of constants.ALL_LANGUAGES) {
    const filename = path.resolve('src/locales', lang, 'deprecated.json');
    if (fs.existsSync(filename)) {
      for (const phrase of Object.keys(JSON.parse(fs.readFileSync(filename, 'utf8')))) {
        phrases.add(phrase);
      }
    }
  }
  return phrases;
}

/**
 * The percentage of phrases each language translates, rounded down.
 *
 * There is no master list of English phrases, so this only counts phrases that at least
 * `MIN_LANGUAGES` languages translate. That leaves out most phrases the game no longer uses.
 */
function getTranslationProgress(translations: {[phrase: string]: Translation}): Record<string, number> {
  const MIN_LANGUAGES = 3;
  const deprecated = getDeprecatedPhrases();
  const counted = Object.entries(translations)
    .filter(([phrase, translation]) => !deprecated.has(phrase) && Object.keys(translation).length >= MIN_LANGUAGES)
    .map(([_phrase, translation]) => translation);

  const progress: Record<string, number> = {};
  for (const lang of constants.ALL_LANGUAGES) {
    if (lang !== 'en') {
      const translated = counted.filter((translation) => translation[lang] !== undefined).length;
      progress[lang] = Math.floor(100 * translated / counted.length);
    }
  }
  return progress;
}

function writeTranslations() {
  const translations = getAllTranslations();
  fs.writeFileSync('src/genfiles/translations.json', JSON.stringify(translations));
  fs.writeFileSync('src/genfiles/translation_progress.json', JSON.stringify(getTranslationProgress(translations)));
}

mkdirQuietly('src/genfiles');

writeBuildMetadata();
generateTranslations();
writeTranslations();
