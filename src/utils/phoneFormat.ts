import { CountryInfo } from '../types';

export function parseCountriesTxt(raw: string): CountryInfo[] {
  const list: CountryInfo[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(';');
    if (parts.length < 3) continue;
    list.push({
      callingCode: parts[0].trim(),
      isoCode: parts[1].trim(),
      name: parts[2].trim(),
      pattern: (parts[3] || '').trim(),
    });
  }
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

export function formatPhoneWithCountries(input: string, countries: CountryInfo[]): {
  formatted: string;
  country: CountryInfo | null;
} {
  const digits = input.replace(/\D/g, '');
  if (!digits) {
    return { formatted: '', country: null };
  }

  // Longest calling code match first (mirrors PhoneFormat.java prefix matching)
  const sortedByCodeLen = [...countries].sort(
    (a, b) => b.callingCode.length - a.callingCode.length
  );
  const match = sortedByCodeLen.find((c) => digits.startsWith(c.callingCode)) || null;

  if (!match) {
    return { formatted: `+${digits}`, country: null };
  }

  const subscriber = digits.slice(match.callingCode.length);
  if (!subscriber) {
    return { formatted: `+${match.callingCode}`, country: match };
  }

  if (!match.pattern) {
    return { formatted: `+${match.callingCode} ${subscriber}`, country: match };
  }

  let out = '';
  let idx = 0;
  for (const ch of match.pattern) {
    if (idx >= subscriber.length) break;
    if (ch === 'X') {
      out += subscriber[idx++];
    } else {
      out += ch;
    }
  }
  if (idx < subscriber.length) {
    out += subscriber.slice(idx);
  }

  return {
    formatted: `+${match.callingCode} ${out}`,
    country: match,
  };
}
