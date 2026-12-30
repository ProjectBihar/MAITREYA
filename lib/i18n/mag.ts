import type { UiMessages } from "./en";

/**
 * Magahi (मगही) interface strings.
 * Drafted in standard Devanagari Magahi — recommended for a native-editor
 * pass on editorial tone. Missing/blank keys fall back to English.
 */
export const mag: Partial<UiMessages> = {
  // Brand & global
  "site.tagline": "बिहार के अगला अध्याय ला विचार, प्रमाण आउ कहानी।",
  "site.homeDescription": "बिहार के भविष्य पर लमहर आ गम्हीर विचार ला एगो विश्वस्तरीय मंच। निबंध, रिपोर्टिंग आउ तर्क जे राज्य के दिशा के बौद्धिक गम्हीरता से देखऽ हई।",
  "site.titleSuffix": "— MAITREYA",
  "site.skipToContent": "मुख्य सामग्री पर जाऊ",
  "site.parentLinePrefix": "एगो ",
  "site.parentSub": "पहल",
  "site.parentFooter": "PrōjectBihar के एगो पहल",

  // Header & menu
  "header.homeAria": "MAITREYA होम",
  "header.backAria": "पीछे जाऊ",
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
  "footer.explore": "घूमू आउ देखू",
  "footer.sections": "खंड सभ",
  "footer.follow": "जुड़ू",
  "footer.home": "होम",
  "footer.archive": "संग्रह",
  "footer.search": "खोजू",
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
  "home.prevPicksAria": "पीछू वाला तीन गो संपादक के पसंद देखाऊ",
  "home.nextPicksAria": "आगे वाला तीन गो संपादक के पसंद देखाऊ",
  "home.more": "आउ देखू",
  "home.loading": "लोड हो रहल हई…",
  "home.loadMoreError": "आउ लेख न लोड हो सकलई।",
  "home.readAria": "पढ़ू: {title}",
  "home.defaultSection": "बिहार के भविष्य",
  "home.empty": "अभी कौनो प्रकाशित लेख न हई।",
  "home.archiveLink": "संग्रह देखू",

  // Newsletter box
  "newsletter.kicker": "MAITREYA से जुड़ल रहू",
  "newsletter.heading": "MAITREYA से एगो विचारशील चिट्ठी।",
  "newsletter.emailLabel": "ईमेल पता",
  "newsletter.emailPlaceholder": "ईमेल पता",
  "newsletter.subscribe": "जुड़ू",
  "newsletter.subscribing": "जोड़ल जा रहल हई…",
  "newsletter.emptyEmail": "कृपया अपन ईमेल लिखू।",
  "newsletter.successFallback": "अपने सूची में जुड़ गेली।",
  "newsletter.errorFallback": "कुछ गड़बड़ हो गेलई।",
  "newsletter.networkError": "नेटवर्क गड़बड़ी। कृपया फेर से कोशिश करू।",

  // Article page
  "article.notFoundTitle": "लेख न मिललई",
  "article.minRead": "{minutes} मिनट के पाठ",
  "article.readingTimeAria": "पढ़े के समय",
  "article.correction": "सुधार",
  "article.updated": "अपडेट कयल गेलई",
  "article.aboutAuthor": "लेखक के परिचय",
  "article.readMore": "आउ पढ़ू →",
  "article.preparing": "ई लेख प्रकाशन ला तैयार कयल जा रहल हई।",
  "article.moreFrom": "MAITREYA से आउ",
  "article.pullQuotes": "खास उद्धरण",
  "article.noteLabel": "टिप्पणी",
  "article.sourcesLabel": "स्रोत सभ",
  "article.notesLabel": "टिप्पणी सभ",
  "article.footnoteAria": "पादटिप्पणी {number}",
  "article.footnoteBackAria": "पादटिप्पणी संदर्भ {number} पर वापस जाऊ",
  "article.fallbackNote": "ई लेख अभी {language} में उपलब्ध न हई। अंग्रेजी रूप देखावल जा रहल हई।",
  "article.fallbackNoteGeneric": "अंग्रेजी रूप देखावल जा रहल हई।",

  // Translation credit & rights
  "credit.heading": "अनुवाद श्रेय",
  "credit.originalTitle": "मूल शीर्षक",
  "credit.originalAuthor": "मूल लेखक",
  "credit.translator": "अनुवादक",
  "credit.source": "स्रोत",
  "credit.rights": "अधिकार",
  "credit.rightsPublicDomain": "सार्वजनिक क्षेत्र",
  "credit.rightsPermissionReceived": "अनुमति मिलल हई",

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
  "archive.description": "MAITREYA के हर प्रकाशित निबंध, रिपोर्टिंग आउ तर्क, नया से पुरान क्रम में।",
  "archive.kicker": "संग्रह",
  "archive.heading": "जे कुछ हम प्रकाशित कयली ह।",
  "archive.emptyCount": "अभी कौनो लेख न हई।",
  "archive.rangeCount": "{total} में से {first}–{last} · नया से पुरान",
  "archive.emptyMessage": "अभी कुछ प्रकाशित न भेलई ह।",

  // Section page
  "section.kicker": "खंड",
  "section.notFoundTitle": "खंड न मिललई",
  "section.description": "{name} खंड के निबंध आउ रिपोर्टिंग।",
  "section.emptyCount": "ई खंड में अभी कौनो लेख न हई।",
  "section.rangeCount": "{total} में से {first}–{last}",
  "section.emptyMessage": "{name} में अभी कुछ प्रकाशित न भेलई ह।",

  // Author page
  "author.kicker": "लेखक",
  "author.notFoundTitle": "लेखक न मिललथिन",
  "author.description": "{name} के निबंध आउ रिपोर्टिंग।",
  "author.emptyCount": "अभी कौनो लेख न हई।",
  "author.rangeCount": "{total} में से {first}–{last}",
  "author.emptyMessage": "{name} के अभी कौनो लेख प्रकाशित न भेलई ह।",

  // Search page
  "search.title": "खोजू",
  "search.titleWithQuery": "खोज: {query}",
  "search.description": "MAITREYA पर प्रकाशित निबंध आउ सारांश खोजू।",
  "search.kicker": "खोजू",
  "search.heading": "पत्रिका में खोजू",
  "search.headingWithQuery": "“{query}” ला नतीजा",
  "search.placeholder": "शीर्षक, सारांश आउ लेख पाठ…",
  "search.queryAria": "खोज शब्द",
  "search.button": "खोजू",
  "search.matchSingular": "{total} नतीजा मिललई",
  "search.matchPlural": "{total} नतीजा मिललई",
  "search.emptyMessage": "“{query}” से मिलत कौनो प्रकाशित लेख न मिललई। छोट शब्द से कोशिश करू।",
  "search.prompt": "कौनो लेखक, विचार या जगह से शुरू करू।",
  "search.promptArchiveLink": "या संग्रह पढ़ू →",

  // Pagination
  "pager.aria": "पन्ना क्रम",
  "pager.newer": "← नया",
  "pager.older": "पुरान →",
  "pager.state": "पन्ना {page} / {totalPages}",

  // Contact form
  "contact.name": "नाम",
  "contact.email": "ईमेल",
  "contact.message": "संदेश",
  "contact.send": "भेजू",
  "contact.sending": "भेजल जा रहल हई…",
  "contact.successFallback": "धन्यवाद। अपने के संदेश मिल गेलई।",
  "contact.errorFallback": "कुछ गड़बड़ हो गेलई।",
  "contact.networkError": "नेटवर्क गड़बड़ी। कृपया फेर से कोशिश करू।",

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
