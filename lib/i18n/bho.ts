import type { UiMessages } from "./en";

/**
 * Bhojpuri (भोजपुरी) interface strings.
 * Drafted in standard Devanagari Bhojpuri — recommended for a native-editor
 * pass on editorial tone. Missing/blank keys fall back to English.
 */
export const bho: Partial<UiMessages> = {
  // Brand & global
  "site.tagline": "बिहार के अगिला अध्याय खातिर विचार, प्रमाण आ कहानी।",
  "site.homeDescription": "बिहार के भविष्य पर गहिरा आ लमहर लेखन खातिर एगो गंभीर, विश्वस्तरीय मंच। निबंध, रिपोर्टिंग आ तर्क जे राज्य के दिशा के बौद्धिक गंभीरता से देखेला।",
  "site.titleSuffix": "— MAITREYA",
  "site.skipToContent": "मुख्य सामग्री पर जाईं",
  "site.parentLinePrefix": "एगो ",
  "site.parentSub": "पहल",
  "site.parentFooter": "PrōjectBihar के एगो पहल",

  // Header & menu
  "header.homeAria": "MAITREYA होम",
  "header.backAria": "पाछा जाईं",
  "header.openMenu": "मेनू खोलीं",
  "header.closeMenu": "मेनू बंद करीं",
  "header.toggleTheme": "थीम बदलीं",
  "header.languageLabel": "भाषा",
  "header.switchLanguage": "भाषा बदलीं",
  "menu.sections": "खंड सभ",
  "menu.theJournal": "पत्रिका",
  "menu.archive": "संग्रह",
  "menu.search": "खोजीं",
  "menu.about": "परिचय",
  "menu.contact": "संपर्क",

  // Footer
  "footer.explore": "घूमीं आ देखीं",
  "footer.sections": "खंड सभ",
  "footer.follow": "जुड़ीं",
  "footer.home": "होम",
  "footer.archive": "संग्रह",
  "footer.search": "खोजीं",
  "footer.about": "परिचय",
  "footer.masthead": "संपादकीय मंडल",
  "footer.contact": "संपर्क",
  "footer.theLetter": "चिट्ठी",
  "footer.rss": "RSS",
  "footer.privacy": "गोपनीयता",
  "footer.ethics": "आचार संहिता",
  "footer.policiesAria": "नीति सभ",
  "footer.xTwitter": "X / Twitter",

  // Home page
  "home.featureKicker": "खास लेख",
  "home.by": "लेखक",
  "home.editorPicks": "संपादक के पसंद",
  "home.prevPicksAria": "पाछिल तीन गो संपादक के पसंद देखाईं",
  "home.nextPicksAria": "अगिला तीन गो संपादक के पसंद देखाईं",
  "home.more": "आउर देखीं",
  "home.loading": "लोड हो रहल बा…",
  "home.loadMoreError": "आउर लेख ना लोड हो सकल।",
  "home.readAria": "पढ़ीं: {title}",
  "home.defaultSection": "बिहार के भविष्य",
  "home.empty": "अभी कवनो प्रकाशित लेख नइखे।",
  "home.archiveLink": "संग्रह देखीं",

  // Newsletter box
  "newsletter.kicker": "MAITREYA से जुड़ल रहीं",
  "newsletter.heading": "MAITREYA से एगो विचारशील चिट्ठी।",
  "newsletter.emailLabel": "ईमेल पता",
  "newsletter.emailPlaceholder": "ईमेल पता",
  "newsletter.subscribe": "जुड़ीं",
  "newsletter.subscribing": "जोड़ल जा रहल बा…",
  "newsletter.emptyEmail": "कृपया आपन ईमेल डालीं।",
  "newsletter.successFallback": "रउआ सूची में जुड़ गइनीं।",
  "newsletter.errorFallback": "कुछ गड़बड़ हो गइल।",
  "newsletter.networkError": "नेटवर्क गड़बड़ी। कृपया फेर से कोशिश करीं।",

  // Article page
  "article.notFoundTitle": "लेख ना मिलल",
  "article.minRead": "{minutes} मिनट के पाठ",
  "article.readingTimeAria": "पढ़े के समय",
  "article.correction": "सुधार",
  "article.updated": "अपडेट कइल गइल",
  "article.aboutAuthor": "लेखक के परिचय",
  "article.readMore": "आउर पढ़ीं →",
  "article.preparing": "ई लेख प्रकाशन खातिर तैयार कइल जा रहल बा।",
  "article.moreFrom": "MAITREYA से आउर",
  "article.pullQuotes": "खास उद्धरण",
  "article.noteLabel": "टिप्पणी",
  "article.sourcesLabel": "स्रोत सभ",
  "article.notesLabel": "टिप्पणी सभ",
  "article.footnoteAria": "पादटिप्पणी {number}",
  "article.footnoteBackAria": "पादटिप्पणी संदर्भ {number} पर वापस जाईं",
  "article.fallbackNote": "ई लेख अभी {language} में उपलब्ध नइखे। अंग्रेजी रूप देखावल जा रहल बा।",
  "article.fallbackNoteGeneric": "अंग्रेजी रूप देखावल जा रहल बा।",

  // Translation credit & rights
  "credit.heading": "अनुवाद श्रेय",
  "credit.originalTitle": "मूल शीर्षक",
  "credit.originalAuthor": "मूल लेखक",
  "credit.translator": "अनुवादक",
  "credit.source": "स्रोत",
  "credit.rights": "अधिकार",
  "credit.rightsPublicDomain": "सार्वजनिक क्षेत्र",
  "credit.rightsPermissionReceived": "अनुमति मिलल बा",

  // Share buttons
  "share.aria": "ई लेख साझा करीं",
  "share.x": "X पर साझा करीं",
  "share.facebook": "Facebook पर साझा करीं",
  "share.whatsapp": "WhatsApp पर साझा करीं",
  "share.linkedin": "LinkedIn पर साझा करीं",

  // Article formats
  "format.essay": "निबंध",
  "format.reportage": "रिपोर्टिंग",
  "format.interview": "साक्षात्कार",
  "format.analysis": "विश्लेषण",
  "format.review": "समीक्षा",

  // Archive page
  "archive.title": "संग्रह",
  "archive.description": "MAITREYA के हर प्रकाशित निबंध, रिपोर्टिंग आ तर्क, नया से पुरान क्रम में।",
  "archive.kicker": "संग्रह",
  "archive.heading": "जवन कुछ हम प्रकाशित कइले बानीं।",
  "archive.emptyCount": "अभी कवनो लेख नइखे।",
  "archive.rangeCount": "{total} में से {first}–{last} · नया से पुरान",
  "archive.emptyMessage": "अभी कुछ प्रकाशित नइखे भइल।",

  // Section page
  "section.kicker": "खंड",
  "section.notFoundTitle": "खंड ना मिलल",
  "section.description": "{name} खंड के निबंध आ रिपोर्टिंग।",
  "section.emptyCount": "एह खंड में अभी कवनो लेख नइखे।",
  "section.rangeCount": "{total} में से {first}–{last}",
  "section.emptyMessage": "{name} में अभी कुछ प्रकाशित नइखे भइल।",

  // Author page
  "author.kicker": "लेखक",
  "author.notFoundTitle": "लेखक ना मिललन",
  "author.description": "{name} के निबंध आ रिपोर्टिंग।",
  "author.emptyCount": "अभी कवनो लेख नइखे।",
  "author.rangeCount": "{total} में से {first}–{last}",
  "author.emptyMessage": "{name} के अभी कवनो लेख प्रकाशित नइखे भइल।",

  // Search page
  "search.title": "खोजीं",
  "search.titleWithQuery": "खोज: {query}",
  "search.description": "MAITREYA पर प्रकाशित निबंध आ सारांश खोजीं।",
  "search.kicker": "खोजीं",
  "search.heading": "पत्रिका में खोजीं",
  "search.headingWithQuery": "“{query}” खातिर नतीजा",
  "search.placeholder": "शीर्षक, सारांश आ लेख पाठ…",
  "search.queryAria": "खोज शब्द",
  "search.button": "खोजीं",
  "search.matchSingular": "{total} नतीजा मिलल",
  "search.matchPlural": "{total} नतीजा मिलल",
  "search.emptyMessage": "“{query}” से मिलत कवनो प्रकाशित लेख ना मिलल। छोट शब्द से कोशिश करीं।",
  "search.prompt": "कवनो लेखक, विचार भा जगह से शुरू करीं।",
  "search.promptArchiveLink": "भा संग्रह पढ़ीं →",

  // Pagination
  "pager.aria": "पन्ना क्रम",
  "pager.newer": "← नया",
  "pager.older": "पुरान →",
  "pager.state": "पन्ना {page} / {totalPages}",

  // Contact form
  "contact.name": "नाम",
  "contact.email": "ईमेल",
  "contact.message": "संदेश",
  "contact.send": "भेजीं",
  "contact.sending": "भेजल जा रहल बा…",
  "contact.successFallback": "धन्यवाद। राउर संदेश मिल गइल।",
  "contact.errorFallback": "कुछ गड़बड़ हो गइल।",
  "contact.networkError": "नेटवर्क गड़बड़ी। कृपया फेर से कोशिश करीं।",

  // Months (full)
  "month.long.0": "जनवरी",
  "month.long.1": "फरवरी",
  "month.long.2": "मार्च",
  "month.long.3": "अप्रैल",
  "month.long.4": "मई",
  "month.long.5": "जून",
  "month.long.6": "जुलाई",
  "month.long.7": "अगस्त",
  "month.long.8": "सितंबर",
  "month.long.9": "अक्टूबर",
  "month.long.10": "नवंबर",
  "month.long.11": "दिसंबर",

  // Months (short)
  "month.short.0": "जन",
  "month.short.1": "फर",
  "month.short.2": "मार्च",
  "month.short.3": "अप्रैल",
  "month.short.4": "मई",
  "month.short.5": "जून",
  "month.short.6": "जुलाई",
  "month.short.7": "अग",
  "month.short.8": "सित",
  "month.short.9": "अक्टू",
  "month.short.10": "नव",
  "month.short.11": "दिस",
};
