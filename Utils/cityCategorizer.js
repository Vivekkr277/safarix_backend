
// utils/cityCategorizer.js
export const categorizeCity = (cityName) => {
  const lower = cityName.toLowerCase();

  if (["manali", "shimla", "darjeeling", "leh"].some(k => lower.includes(k))) {
    return "mountain";
  }
  if (["goa", "varkala", "puri", "pondicherry"].some(k => lower.includes(k))) {
    return "beach";
  }
  if (["jaisalmer", "bikaner", "thar"].some(k => lower.includes(k))) {
    return "desert";
  }
  if (["varanasi", "haridwar", "rishikesh", "tirupati"].some(k => lower.includes(k))) {
    return "spiritual";
  }
  if (["shimla", "manali", "ooty", "goa", "kerala"].some(k => lower.includes(k))) {
    return "honeymoon";
  }
  return "other";
};