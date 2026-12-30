import type { UiMessages } from "./en";

/**
 * Maithili (मैथिली) interface strings.
 * Drafted in standard Devanagari Maithili — recommended for a native-editor
 * pass on editorial tone. Missing/blank keys fall back to English.
 */
export const mai: Partial<UiMessages> = {
  // Brand & global
  "site.tagline": "बिहारक अगिला अध्याय लेल विचार, प्रमाण आ कथा।",
  "site.homeDescription": "बिहारक भविष्य पर दीर्घ-रूप विचारक लेल एकटा गंभीर आ विश्वस्तरीय मंच। निबंध, रिपोर्टिंग आ तर्क जे राज्यक दिशा केँ बौद्धिक गंभीरता सँ देखैत अछि।",
  "site.titleSuffix": "— MAITREYA",
  "site.skipToContent": "मुख्य सामग्री पर जाऊ",
  "site.parentLinePrefix": "एक ",
  "site.parentSub": "पहल",
  "site.parentFooter": "PrōjectBihar केर एक पहल",

  // Header & menu
  "header.homeAria": "MAITREYA होम",
  "header.backAria": "पाछू जाऊ",
  "header.openMenu": "मेनू खोलू",
  "header.closeMenu": "मेनू बंद करू",
  "header.toggleTheme": "थीम बदलू",
  "header.languageLabel": "भाषा",
  "header.switchLanguage": "भाषा बदलू",
  "menu.sections": "खंड सभ",
  "menu.theJournal": "पत्रिका",
  "menu.archive": "संग्रह",
  "menu.search": "खोजू",
  "menu.about": "परिचय",
  "menu.contact": "संपर्क",

  // Footer
  "footer.explore": "अन्वेषण करू",
  "footer.sections": "खंड सभ",
  "footer.follow": "अनुसरण करू",
  "footer.home": "होम",
  "footer.archive": "संग्रह",
  "footer.search": "खोजू",
  "footer.about": "परिचय",
  "footer.masthead": "संपादकीय मंडल",
  "footer.contact": "संपर्क",
  "footer.theLetter": "पत्र",
  "footer.rss": "RSS",
  "footer.privacy": "गोपनीयता",
  "footer.ethics": "आचार संहिता",
  "footer.policiesAria": "नीति सभ",
  "footer.xTwitter": "X / Twitter",

  // Home page
  "home.featureKicker": "विशेष लेख",
  "home.by": "लेखक",
  "home.editorPicks": "संपादकक पसंद",
  "home.prevPicksAria": "पिछला तीन संपादकक पसंद देखाऊ",
  "home.nextPicksAria": "अगिला तीन संपादकक पसंद देखाऊ",
  "home.more": "आओर देखू",
  "home.loading": "लोड भऽ रहल अछि…",
  "home.loadMoreError": "आओर लेख नहि लोड भऽ सकल।",
  "home.readAria": "पढ़ू: {title}",
  "home.defaultSection": "बिहारक भविष्य",
  "home.empty": "एखन कोनो प्रकाशित लेख नहि अछि।",
  "home.archiveLink": "संग्रह देखू",

  // Newsletter box
  "newsletter.kicker": "MAITREYA सँ जुड़ल रहू",
  "newsletter.heading": "MAITREYA सँ एकटा विचारशील पत्र।",
  "newsletter.emailLabel": "ईमेल पता",
  "newsletter.emailPlaceholder": "ईमेल पता",
  "newsletter.subscribe": "सदस्य बनू",
  "newsletter.subscribing": "जोड़ल जा रहल अछि…",
  "newsletter.emptyEmail": "कृपया अपन ईमेल लिखू।",
  "newsletter.successFallback": "अहाँ सूची मे जुड़ि गेल छी।",
  "newsletter.errorFallback": "किछु गड़बड़ भऽ गेल।",
  "newsletter.networkError": "नेटवर्क त्रुटि। कृपया फेर सँ प्रयास करू।",

  // Article page
  "article.notFoundTitle": "लेख नहि भेटल",
  "article.minRead": "{minutes} मिनट केर पाठ",
  "article.readingTimeAria": "पढ़बाक समय",
  "article.correction": "संशोधन",
  "article.updated": "अद्यतन",
  "article.aboutAuthor": "लेखकक परिचय",
  "article.readMore": "आओर पढ़ू →",
  "article.preparing": "ई लेख प्रकाशनक लेल तैयार कएल जा रहल अछि।",
  "article.moreFrom": "MAITREYA सँ आओर",
  "article.pullQuotes": "प्रमुख उद्धरण",
  "article.noteLabel": "टिप्पणी",
  "article.sourcesLabel": "स्रोत सभ",
  "article.notesLabel": "टिप्पणी सभ",
  "article.footnoteAria": "पादटिप्पणी {number}",
  "article.footnoteBackAria": "पादटिप्पणी संदर्भ {number} पर वापस जाऊ",
  "article.fallbackNote": "ई लेख एखन {language} मे उपलब्ध नहि अछि। अंग्रेजी संस्करण देखाओल जा रहल अछि।",
  "article.fallbackNoteGeneric": "अंग्रेजी संस्करण देखाओल जा रहल अछि।",

  // Translation credit & rights
  "credit.heading": "अनुवाद श्रेय",
  "credit.originalTitle": "मूल शीर्षक",
  "credit.originalAuthor": "मूल लेखक",
  "credit.translator": "अनुवादक",
  "credit.source": "स्रोत",
  "credit.rights": "अधिकार",
  "credit.rightsPublicDomain": "सार्वजनिक क्षेत्र",
  "credit.rightsPermissionReceived": "अनुमति प्राप्त",

  // Share buttons
  "share.aria": "ई लेख साझा करू",
  "share.x": "X पर साझा करू",
  "share.facebook": "Facebook पर साझा करू",
  "share.whatsapp": "WhatsApp पर साझा करू",
  "share.linkedin": "LinkedIn पर साझा करू",

  // Article formats
  "format.essay": "निबंध",
  "format.reportage": "रिपोर्टिंग",
  "format.interview": "साक्षात्कार",
  "format.analysis": "विश्लेषण",
  "format.review": "समीक्षा",

  // Archive page
  "archive.title": "संग्रह",
  "archive.description": "MAITREYA केर प्रत्येक प्रकाशित निबंध, रिपोर्टिंग आ तर्क, नव सँ पुरान क्रम मे।",
  "archive.kicker": "संग्रह",
  "archive.heading": "जे किछु हम प्रकाशित कएने छी।",
  "archive.emptyCount": "एखन कोनो लेख नहि अछि।",
  "archive.rangeCount": "{total} मे सँ {first}–{last} · नव सँ पुरान",
  "archive.emptyMessage": "एखन किछु प्रकाशित नहि भेल अछि।",

  // Section page
  "section.kicker": "खंड",
  "section.notFoundTitle": "खंड नहि भेटल",
  "section.description": "{name} खंडक निबंध आ रिपोर्टिंग।",
  "section.emptyCount": "एहि खंड मे एखन कोनो लेख नहि अछि।",
  "section.rangeCount": "{total} मे सँ {first}–{last}",
  "section.emptyMessage": "{name} मे एखन किछु प्रकाशित नहि भेल अछि।",

  // Author page
  "author.kicker": "लेखक",
  "author.notFoundTitle": "लेखक नहि भेटला",
  "author.description": "{name} केर निबंध आ रिपोर्टिंग।",
  "author.emptyCount": "एखन कोनो लेख नहि अछि।",
  "author.rangeCount": "{total} मे सँ {first}–{last}",
  "author.emptyMessage": "{name} केर एखन कोनो लेख प्रकाशित नहि भेल अछि।",

  // Search page
  "search.title": "खोजू",
  "search.titleWithQuery": "खोज: {query}",
  "search.description": "MAITREYA पर प्रकाशित निबंध आ सारांश खोजू।",
  "search.kicker": "खोजू",
  "search.heading": "पत्रिका मे खोजू",
  "search.headingWithQuery": "“{query}” केर परिणाम",
  "search.placeholder": "शीर्षक, सारांश आ लेख पाठ…",
  "search.queryAria": "खोज शब्द",
  "search.button": "खोजू",
  "search.matchSingular": "{total} परिणाम भेटल",
  "search.matchPlural": "{total} परिणाम भेटल",
  "search.emptyMessage": "“{query}” सँ मेल खाइत कोनो प्रकाशित लेख नहि भेटल। छोट शब्द सँ प्रयास करू।",
  "search.prompt": "कोनो लेखक, विचार या स्थान सँ शुरू करू।",
  "search.promptArchiveLink": "या संग्रह पढ़ू →",

  // Pagination
  "pager.aria": "पृष्ठ संख्या",
  "pager.newer": "← नवका",
  "pager.older": "पुरान →",
  "pager.state": "पृष्ठ {page} / {totalPages}",

  // Contact form
  "contact.name": "नाम",
  "contact.email": "ईमेल",
  "contact.message": "संदेश",
  "contact.send": "पठाऊ",
  "contact.sending": "पठाओल जा रहल अछि…",
  "contact.successFallback": "धन्यवाद। अहाँक संदेश हमरा भेट गेल।",
  "contact.errorFallback": "किछु गड़बड़ भऽ गेल।",
  "contact.networkError": "नेटवर्क त्रुटि। कृपया फेर सँ प्रयास करू।",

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
