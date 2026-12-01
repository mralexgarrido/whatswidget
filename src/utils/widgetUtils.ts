import { Config } from '../types';

export const DEMO_PHONE_NUMBER = '+13833739407';
export const STORAGE_KEY = 'whatswidget:config:v2';

export type PhoneValidation = {
  isValid: boolean;
  isDemo: boolean;
  digits: string;
  message?: string;
};

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

export function isDemoPhoneNumber(phone: string): boolean {
  const digits = normalizePhoneDigits(phone);
  return digits === normalizePhoneDigits(DEMO_PHONE_NUMBER);
}

export function validatePhoneNumber(phone: string): PhoneValidation {
  const digits = normalizePhoneDigits(phone);
  if (!digits) {
    return {
      isValid: false,
      isDemo: false,
      digits,
      message: 'Enter your WhatsApp phone number with country code.',
    };
  }
  if (digits.length < 7) {
    return {
      isValid: false,
      isDemo: false,
      digits,
      message: 'Number looks too short. Include your country code (e.g. +1).',
    };
  }
  if (digits.length > 15) {
    return {
      isValid: false,
      isDemo: false,
      digits,
      message: 'WhatsApp numbers can have at most 15 digits.',
    };
  }
  const isDemo = isDemoPhoneNumber(phone);
  return {
    isValid: true,
    isDemo,
    digits,
    message: isDemo
      ? 'This is the sample phone number. Replace it with your own WhatsApp number.'
      : undefined,
  };
}

export function resolveMessageTokens(
  template: string,
  context: { pageTitle: string; pageUrl: string },
): string {
  return template
    .replace(/\{\{\s*page_title\s*\}\}/gi, context.pageTitle)
    .replace(/\{\{\s*page_url\s*\}\}/gi, context.pageUrl);
}

export function buildWhatsAppUrl(
  phoneNumber: string,
  message: string,
  context?: { pageTitle: string; pageUrl: string },
): string {
  const phone = normalizePhoneDigits(phoneNumber);
  const resolved = context ? resolveMessageTokens(message, context) : message;
  return `https://api.whatsapp.com/send/?phone=${phone}&text=${encodeURIComponent(
    resolved,
  )}&type=phone_number&app_absent=0`;
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'WA';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export function isColorDark(hex: string): boolean {
  const raw = hex.replace('#', '').trim();
  const normalized =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return false;
  }
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.52;
}

export function getContrastingTextColor(backgroundHex: string): string {
  return isColorDark(backgroundHex) ? '#f8fafc' : '#111827';
}

export function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getBrowserTimezone(): string {
  try {
    return (
      Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York'
    );
  } catch {
    return 'America/New_York';
  }
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function isWithinWorkingHours(
  workingHours: Config['workingHours'],
  now: Date = new Date(),
): boolean {
  if (!workingHours.enabled) return true;

  let day = now.getDay();
  let hours = now.getHours();
  let minutes = now.getMinutes();

  if (workingHours.timezone) {
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: workingHours.timezone,
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const parts = formatter.formatToParts(now);
      const weekdayPart = parts.find((p) => p.type === 'weekday')?.value;
      const hourPart = parts.find((p) => p.type === 'hour')?.value;
      const minutePart = parts.find((p) => p.type === 'minute')?.value;
      if (weekdayPart && weekdayPart in WEEKDAY_MAP) {
        day = WEEKDAY_MAP[weekdayPart];
      }
      if (hourPart !== undefined && minutePart !== undefined) {
        const parsedHour = parseInt(hourPart, 10);
        hours = parsedHour === 24 ? 0 : parsedHour;
        minutes = parseInt(minutePart, 10);
      }
    } catch {
      // Fallback to local time if timezone string is unsupported
    }
  }

  if (!workingHours.days.includes(day)) return false;

  const [startH, startM] = workingHours.startTime.split(':').map(Number);
  const [endH, endM] = workingHours.endTime.split(':').map(Number);
  if (
    Number.isNaN(startH) ||
    Number.isNaN(startM) ||
    Number.isNaN(endH) ||
    Number.isNaN(endM)
  ) {
    return true;
  }

  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;
  const nowMinutes = hours * 60 + minutes;

  if (endMinutes >= startMinutes) {
    return nowMinutes >= startMinutes && nowMinutes <= endMinutes;
  }
  // Overnight shift support (e.g. 22:00 - 06:00)
  return nowMinutes >= startMinutes || nowMinutes <= endMinutes;
}

export function mergeWithDefaultConfig(
  partial: Partial<Config>,
  fallback: Config,
): Config {
  return {
    ...fallback,
    ...partial,
    colors: {
      ...fallback.colors,
      ...(partial.colors ?? {}),
    },
    workingHours: {
      ...fallback.workingHours,
      ...(partial.workingHours ?? {}),
      days: Array.isArray(partial.workingHours?.days)
        ? partial.workingHours.days
        : fallback.workingHours.days,
    },
    quickReplies: Array.isArray(partial.quickReplies)
      ? partial.quickReplies.filter((q): q is string => typeof q === 'string')
      : fallback.quickReplies,
    agents: Array.isArray(partial.agents) ? partial.agents : fallback.agents,
  };
}

export function loadSavedConfig(fallback: Config): Config {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Config>;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return mergeWithDefaultConfig(parsed, fallback);
  } catch {
    return fallback;
  }
}

export function saveConfig(config: Config): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function clearSavedConfig(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

export function parseConfigFromSnippet(
  snippet: string,
  fallback: Config,
): { ok: true; config: Config } | { ok: false; error: string } {
  const trimmed = snippet.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Paste your existing WhatsWidget snippet first.',
    };
  }

  // Match `var config = {...};` or `const config = {...};`
  const markerMatch = trimmed.match(/(?:var|const|let)\s+config\s*=\s*/);
  if (!markerMatch || markerMatch.index === undefined) {
    return {
      ok: false,
      error:
        'Could not find a WhatsWidget configuration in that snippet. Make sure you pasted the full <script> tag.',
    };
  }

  const startIdx = markerMatch.index + markerMatch[0].length;
  if (trimmed[startIdx] !== '{') {
    return {
      ok: false,
      error: 'Found a config marker, but it is not a valid JSON object.',
    };
  }

  // Walk balanced braces while respecting string literals
  let depth = 0;
  let inString = false;
  let escaped = false;
  let endIdx = -1;

  for (let i = startIdx; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
    } else {
      if (ch === '"') {
        inString = true;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) {
          endIdx = i + 1;
          break;
        }
      }
    }
  }

  if (endIdx === -1) {
    return {
      ok: false,
      error: 'The snippet appears cut off before the configuration finishes.',
    };
  }

  try {
    const jsonSlice = trimmed.slice(startIdx, endIdx);
    const parsed = JSON.parse(jsonSlice) as Partial<Config>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Configuration data is invalid.' };
    }
    if (
      typeof parsed.phoneNumber !== 'string' &&
      typeof parsed.name !== 'string'
    ) {
      return {
        ok: false,
        error: 'This JSON does not look like a WhatsWidget configuration.',
      };
    }
    return {
      ok: true,
      config: mergeWithDefaultConfig(parsed, fallback),
    };
  } catch {
    return {
      ok: false,
      error:
        'Could not parse the widget configuration. Check that the snippet was copied cleanly.',
    };
  }
}

export function formatSnippetSize(code: string): string {
  const bytes = new TextEncoder().encode(code).length;
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function compressImageFileToDataUrl(
  file: File,
  maxSizePx = 96,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select an image file (PNG, JPG, or WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(
          maxSizePx / img.width,
          maxSizePx / img.height,
          1,
        );
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser canvas unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
