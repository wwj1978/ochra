import site, { enabled, urls, ownHomes } from 'virtual:ochra/site';

export { site, enabled, urls };
export const languages: string[] = site.languages;
/** Languages that have a home page. A site with its own pages lists them in `homeLanguages`. */
export const homeLanguages = enabled.home ? languages : ownHomes ?? languages.slice(0, 1);
export const defaultLang = languages[0];
export const home = (lang: string) => (lang === defaultLang ? '/' : `/${lang}${urls === 'directory' ? '/' : ''}`);
export const content = (lang: string) => site.content[lang];
/** Character references keep the address out of the plain HTML source. */
export const entities = (text: string) => [...text].map((c) => `&#${c.codePointAt(0)};`).join('');
