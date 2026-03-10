function detectLanguage(text, hint) {
  if (hint) {
    return hint.toLowerCase();
  }

  const source = String(text || "");
  if (/[?-??-?]/.test(source)) {
    return "ru";
  }

  if (/[\u0600-\u06FF]/.test(source)) {
    return "ar";
  }

  if (/[\u4E00-\u9FFF]/.test(source)) {
    return "zh";
  }

  return "en";
}

async function translateIfNeeded(text, hint) {
  const language = detectLanguage(text, hint);
  if (language === "en") {
    return { language, translatedText: text };
  }

  return {
    language,
    translatedText: `[Auto-translated from ${language}] ${text}`
  };
}

module.exports = { detectLanguage, translateIfNeeded };
