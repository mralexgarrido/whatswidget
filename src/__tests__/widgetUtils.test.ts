import { DEFAULT_CONFIG } from '../constants';
import {
  buildWhatsAppUrl,
  escapeHtml,
  getContrastingTextColor,
  getInitials,
  isWithinWorkingHours,
  parseConfigFromSnippet,
  resolveMessageTokens,
  validatePhoneNumber,
} from '../utils/widgetUtils';

describe('widgetUtils', () => {
  it('flags empty, short, demo, and valid phone numbers', () => {
    expect(validatePhoneNumber('').isValid).toBe(false);
    expect(validatePhoneNumber('12345').isValid).toBe(false);

    const demo = validatePhoneNumber('+13833739407');
    expect(demo.isValid).toBe(true);
    expect(demo.isDemo).toBe(true);

    const real = validatePhoneNumber('+1 (415) 555-0199');
    expect(real.isValid).toBe(true);
    expect(real.isDemo).toBe(false);
    expect(real.digits).toBe('14155550199');
  });

  it('replaces page context placeholders in messages and WhatsApp URLs', () => {
    const msg = resolveMessageTokens(
      'Hi! Asking about {{page_title}} at {{page_url}}',
      {
        pageTitle: 'Espresso Machine',
        pageUrl: 'https://shop.example/espresso',
      },
    );
    expect(msg).toBe(
      'Hi! Asking about Espresso Machine at https://shop.example/espresso',
    );

    const url = buildWhatsAppUrl('+1 (415) 555-0199', 'Order {{page_title}}', {
      pageTitle: 'Latte',
      pageUrl: 'https://shop.example/latte',
    });
    expect(url).toBe(
      'https://api.whatsapp.com/send/?phone=14155550199&text=Order%20Latte&type=phone_number&app_absent=0',
    );
  });

  it('evaluates working hours in the configured business timezone', () => {
    const schedule = {
      enabled: true,
      timezone: 'America/New_York',
      startTime: '09:00',
      endTime: '17:00',
      days: [1, 2, 3, 4, 5],
      offlineMessage: 'Closed',
    };

    // Tuesday 2026-06-16 at 15:00 UTC -> 11:00 AM New York (EDT) -> Online
    expect(
      isWithinWorkingHours(schedule, new Date('2026-06-16T15:00:00Z')),
    ).toBe(true);
    // Tuesday 2026-06-16 at 23:00 UTC -> 7:00 PM New York (EDT) -> Offline
    expect(
      isWithinWorkingHours(schedule, new Date('2026-06-16T23:00:00Z')),
    ).toBe(false);
    // Sunday 2026-06-14 at 15:00 UTC -> Sunday in NY -> Offline
    expect(
      isWithinWorkingHours(schedule, new Date('2026-06-14T15:00:00Z')),
    ).toBe(false);
  });

  it('picks contrasting text color for dark and light backgrounds', () => {
    expect(getContrastingTextColor('#334155')).toBe('#f8fafc');
    expect(getContrastingTextColor('#0f172a')).toBe('#f8fafc');
    expect(getContrastingTextColor('#ffffff')).toBe('#111827');
    expect(getContrastingTextColor('#f1f5f9')).toBe('#111827');
  });

  it('computes initials and escapes HTML safely', () => {
    expect(getInitials('Sunrise Bakery')).toBe('SB');
    expect(getInitials('Acme')).toBe('AC');
    expect(escapeHtml(`Tom & Jerry's "Best" <Cafe>`)).toBe(
      'Tom &amp; Jerry&#39;s &quot;Best&quot; &lt;Cafe&gt;',
    );
  });

  it('extracts config from ES5 exported snippets and rejects invalid input', () => {
    const custom = {
      ...DEFAULT_CONFIG,
      name: 'Bella Floral',
      phoneNumber: '+447700900123',
      quickReplies: ['Wedding flowers', 'Same-day delivery'],
    };
    const es5Snippet = `<script>\n(function(){var config = ${JSON.stringify(custom)};})();\n</script>`;
    const parsed = parseConfigFromSnippet(es5Snippet, DEFAULT_CONFIG);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.config.name).toBe('Bella Floral');
      expect(parsed.config.phoneNumber).toBe('+447700900123');
      expect(parsed.config.quickReplies).toEqual([
        'Wedding flowers',
        'Same-day delivery',
      ]);
    }

    const bad = parseConfigFromSnippet(
      '<script>alert(1)</script>',
      DEFAULT_CONFIG,
    );
    expect(bad.ok).toBe(false);
  });
});
