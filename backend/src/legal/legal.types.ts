export interface LegalSection {
  id: string;
  title: string;
  body: string;
}

export type LegalPageKey = 'privacy' | 'terms' | 'account-deletion';

export type LegalLanguage = 'en' | 'vi';

/** Everything a document needs, with the configured values already escaped. */
export interface LegalTextContext {
  appName: string;
  operatorName: string;
  contactEmail: string;
  country: string;
  base: string;
}

export interface LegalDocumentContent {
  title: string;
  description: string;
  intro: string;
  glance: Array<[string, string]>;
  sections: LegalSection[];
}

/** Page chrome (navigation, TOC, footer) for one language. */
export interface LegalChrome {
  htmlLang: string;
  skipLink: string;
  brandSub: string;
  navLabel: string;
  nav: Record<LegalPageKey, string>;
  tocTitle: string;
  permalink: string;
  lastUpdated: string;
  appliesTo: string;
  questionsEmail: string;
  operatedBy: string;
  operatedByShort: string;
  copyright: string;
  footerNavLabel: string;
  /** Visible label of the link that switches to the other language. */
  otherLanguageLabel: string;
  languageSwitchAria: string;
  indexTitle: string;
  indexDescription: string;
  indexEyebrow: string;
  indexHeading: string;
  indexLede: string;
  indexCards: Array<[LegalPageKey, string, string, string]>;
}
