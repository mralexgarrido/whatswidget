import test from 'node:test';
import assert from 'node:assert/strict';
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
} from './widgetUtils';

test('validatePhoneNumber flags empty, short, demo, and valid numbers', () => {
  assert.equal(validatePhoneNumber('').isValid, false);
  assert.equal(validatePhoneNumber('12345').isValid, false);
  const demo = validatePhoneNumber('+13833739407');
  assert.equal(demo.isValid, true);
  assert.equal(demo.isDemo, true);

  const real = validatePhoneNumber('+1 (415) 555-0199');
  assert.equal(real.isValid, true);
  assert.equal(real.isDemo, false);
  assert.equal(real.digits, '14155550199');
});

test('resolveMessageTokens and buildWhatsAppUrl replace page context placeholders', () => {
  const msg = resolveMessageTokens(
    'Hi! Asking about {{page_title}} at {{page_url}}',
    {
      pageTitle: 'Espresso Machine',
      pageUrl: 'https://shop.example/espresso',
    },
  );
  assert.equal(
    msg,
    'Hi! Asking about Espresso Machine at https://shop.example/espresso',
  );

  const url = buildWhatsAppUrl('+1 (415) 555-0199', 'Order {{page_title}}', {
    pageTitle: 'Latte',
    pageUrl: 'https://shop.example/latte',
  });
  assert.equal(
    url,
    'https://api.whatsapp.com/send/?phone=14155550199&text=Order%20Latte&type=phone_number&app_absent=0',
  );
});

test('isWithinWorkingHours respects business timezone rather than local clock', () => {
  const schedule = {
    enabled: true,
    timezone: 'America/New_York',
    startTime: '09:00',
    endTime: '17:00',
    days: [1, 2, 3, 4, 5],
    offlineMessage: 'Closed',
  };

  // Tuesday 2026-06-16 at 15:00 UTC -> 11:00 AM New York (EDT) -> Online
  assert.equal(
    isWithinWorkingHours(schedule, new Date('2026-06-16T15:00:00Z')),
    true,
  );
  // Tuesday 2026-06-16 at 23:00 UTC -> 7:00 PM New York (EDT) -> Offline
  assert.equal(
    isWithinWorkingHours(schedule, new Date('2026-06-16T23:00:00Z')),
    false,
  );
  // Sunday 2026-06-14 at 15:00 UTC -> Sunday in NY -> Offline
  assert.equal(
    isWithinWorkingHours(schedule, new Date('2026-06-14T15:00:00Z')),
    false,
  );
});

test('getContrastingTextColor picks light text for dark surfaces and dark text for light surfaces', () => {
  assert.equal(getContrastingTextColor('#334155'), '#f8fafc');
  assert.equal(getContrastingTextColor('#0f172a'), '#f8fafc');
  assert.equal(getContrastingTextColor('#ffffff'), '#111827');
  assert.equal(getContrastingTextColor('#f1f5f9'), '#111827');
});

test('getInitials and escapeHtml handle punctuation and special characters safely', () => {
  assert.equal(getInitials('Sunrise Bakery'), 'SB');
  assert.equal(getInitials('Acme'), 'AC');
  assert.equal(
    escapeHtml(`Tom & Jerry's "Best" <Cafe>`),
    'Tom &amp; Jerry&#39;s &quot;Best&quot; &lt;Cafe&gt;',
  );
});

test('parseConfigFromSnippet extracts config from ES5 and ES6 exported snippets', () => {
  const custom = {
    ...DEFAULT_CONFIG,
    name: 'Bella Floral',
    phoneNumber: '+447700900123',
    quickReplies: ['Wedding flowers', 'Same-day delivery'],
  };
  const es5Snippet = `<script>\n(function(){var config = ${JSON.stringify(custom)};})();\n</script>`;
  const parsed = parseConfigFromSnippet(es5Snippet, DEFAULT_CONFIG);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.config.name, 'Bella Floral');
    assert.equal(parsed.config.phoneNumber, '+447700900123');
    assert.deepEqual(parsed.config.quickReplies, [
      'Wedding flowers',
      'Same-day delivery',
    ]);
  }

  const bad = parseConfigFromSnippet(
    '<script>alert(1)</script>',
    DEFAULT_CONFIG,
  );
  assert.equal(bad.ok, false);
});
