import site, { enabled } from 'virtual:ochra/site';

export { site, enabled };
export const languages: string[] = site.languages;
/** Languages that have a home page; only the default one when the site brings its own. */
export const homeLanguages = enabled.home ? languages : languages.slice(0, 1);
export const defaultLang = languages[0];
export const home = (lang: string) => (lang === defaultLang ? '/' : `/${lang}`);
export const content = (lang: string) => site.content[lang];
/** Character references keep the address out of the plain HTML source. */
export const entities = (text: string) => [...text].map((c) => `&#${c.codePointAt(0)};`).join('');
