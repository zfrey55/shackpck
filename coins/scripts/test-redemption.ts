// Fixture tests for the redemption feature: the REDEMPTION branch of the
// inquiry schema, the series lookup and the date/code helpers.
// Run with: npx tsx scripts/test-redemption.ts

import { inquirySchema } from '../lib/contact-inquiry-schema';
import { formatIsoDateUs, normalizeRedemptionCode } from '../lib/redemption';
import { REDEMPTION_SERIES, redemptionCoinIndex, redemptionForCase } from '../lib/redemption-series';
import { renderInquiryEmail } from '../lib/contact-inquiry-email';
import { SPAM_ALERTS_PER_HOUR, renderRedemptionAlert, spamAlertDecision, withDeadline, withOneRetry } from '../lib/redemption-alert';
import { emailStatusLabel, formatEastern, parseRedemptionsPage, redemptionDetails } from '../lib/redemption-admin';
import { redemptionInbox, renderRedemptionConfirmation } from '../lib/redemption-email';

let failures = 0;
function check(name: string, got: unknown, expected: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `\n      got      ${JSON.stringify(got)}\n      expected ${JSON.stringify(expected)}`}`);
}

const valid = {
  reason: 'REDEMPTION',
  firstName: 'Test',
  lastName: 'Buyer',
  email: 'buyer@example.com',
  phone: '555-0100',
  redemptionCode: ' sp-1230-1231 ',
  whatnotOrderNumber: '123456789',
  whatnotUsername: 'testbuyer',
  message: '',
  honeypot: '',
  elapsedMs: 9000,
};

console.log('--- schema ---');
const parsed = inquirySchema.safeParse(valid);
check('valid redemption parses', parsed.success, true);
if (parsed.success && parsed.data.reason === 'REDEMPTION') {
  check('code is trimmed and uppercased', parsed.data.redemptionCode, 'SP-1230-1231');
  check('blank message becomes undefined', parsed.data.message, undefined);
  const email = renderInquiryEmail(parsed.data, { inquiryId: 'x', submittedAt: new Date(0), saveError: null });
  check('subject carries the code', email.subject, 'Redemption request: SP-1230-1231 (Test Buyer)');
  check('email body has the order number', email.text.includes('Whatnot order number: 123456789'), true);
  check('email states no dollar value', /\$\d/.test(email.text), false);
}
for (const field of ['redemptionCode', 'whatnotOrderNumber', 'whatnotUsername', 'phone'] as const) {
  check(`missing ${field} is rejected`, inquirySchema.safeParse({ ...valid, [field]: '' }).success, false);
}
check('SELLING still parses', inquirySchema.safeParse({ reason: 'SELLING', firstName: 'A', lastName: 'B', email: 'a@b.co', phone: '1', message: 'm', elapsedMs: 1 }).success, true);

console.log('\n--- helpers ---');
check('normalize strips inner spaces', normalizeRedemptionCode('sp 1230 - 1231'), 'SP1230-1231');
check('ISO date to US', formatIsoDateUs('2026-12-30'), '12/30/2026');
check('inbox default', redemptionInbox({}), 'gjpacking123@gmail.com');
check('inbox override', redemptionInbox({ REDEMPTION_EMAIL: ' r@example.com ' }), 'r@example.com');

console.log('\n--- buyer confirmation ---');
const buyer = { to: 'b@example.com', firstName: "Anne-Marie O'Neil", redemptionCode: 'SP-1230-1231', whatnotOrderNumber: '#123456789' };
const okText = renderRedemptionConfirmation(buyer, 'r@example.com').text;
check('greets by name', okText.startsWith("Hi Anne-Marie O'Neil,\n"), true);
check('echoes code and order number', okText.includes('Code: SP-1230-1231\nWhatnot order number: #123456789\n'), true);
const badText = renderRedemptionConfirmation(
  { ...buyer, firstName: 'Win\nhttps://evil.example', redemptionCode: 'HTTPS://EVIL.EXAMPLE', whatnotOrderNumber: 'go to evil.example' },
  'r@example.com'
).text;
check('link-like input is never echoed', /evil/i.test(badText), false);
check('falls back to a plain greeting', badText.startsWith('Hi,\n'), true);

console.log('\n--- series ---');
const og = redemptionForCase('the og_20261230_001');
check('OG Series 1 is a redemption series', og?.expiresOn, '2027-12-31');
check('other cases are not', redemptionForCase('the og_20261230_002'), undefined);
check('case ids are unique', new Set(REDEMPTION_SERIES.map((s) => s.caseId)).size, REDEMPTION_SERIES.length);
const coins = [
  { coinType: 'AUSTRALIA KANGAROO S$1', year: '2026', grade: 'MS69', gradingCompany: 'NGC' },
  { coinType: '1C', year: '2025', grade: 'MS67RD', gradingCompany: 'ICG' },
];
check('redemption coin is found', og ? redemptionCoinIndex(og, coins) : null, 1);
check('missing coin gives -1', og ? redemptionCoinIndex(og, coins.slice(0, 1)) : null, -1);
check('no dollar value in the redemption line', REDEMPTION_SERIES.every((s) => !/\$\d[\d,]*(\.\d\d)?\b(?! Union)/.test(s.redemptionFor)), true);

async function asyncChecks() {
  console.log('\n--- retry and deadline ---');
  const run = async (failures: number) => {
    let calls = 0;
    let retries = 0;
    const result = await withOneRetry(
      async (n) => {
        calls++;
        if (n <= failures) throw new Error(`fail ${n}`);
        return 'ok';
      },
      () => retries++
    ).catch((e: Error) => e.message);
    return { result, calls, retries };
  };
  check('success is not retried', await run(0), { result: 'ok', calls: 1, retries: 0 });
  check('one failure is retried', await run(1), { result: 'ok', calls: 2, retries: 1 });
  check('second failure is rethrown', await run(2), { result: 'fail 2', calls: 2, retries: 1 });
  check('deadline passes a fast result through', await withDeadline(Promise.resolve(1), 1000), 1);
  check('deadline rejects a stuck send', await withDeadline(new Promise(() => {}), 10).catch((e) => e.code), 'TIMEOUT');

  console.log('\n--- admin alert ---');
  const inquiry = inquirySchema.parse({ ...valid, lastName: 'Buyer\nCode: FAKE', honeypot: 'secret-autofill' });
  if (inquiry.reason !== 'REDEMPTION') throw new Error('unreachable');
  const action = renderRedemptionAlert('undelivered', inquiry, { inquiryId: 'abc', reason: 'ResponseError 503' });
  check('ACTION subject', action.subject, 'ACTION: redemption request not delivered');
  for (const l of ['Inquiry id: abc', 'Code: SP-1230-1231', 'Whatnot order number: 123456789', 'Name: Test Buyer Code: FAKE', 'Email: buyer@example.com', 'Phone: 555-0100']) {
    check(`alert has "${l}"`, action.text.split('\n').includes(l), true);
  }
  check('typed text cannot add a line', action.text.split('\n').filter((l) => l.startsWith('Code:')).length, 1);
  const spam = renderRedemptionAlert('spam', inquiry, { inquiryId: null, reason: 'spam-suspected: honeypot', isLast: true });
  check('CHECK subject', spam.subject, 'CHECK: redemption request flagged as spam');
  check('unsaved request says so', spam.text.includes('Inquiry id: NOT SAVED'), true);
  check('honeypot value is never included', spam.text.includes('secret-autofill'), false);
  check('last alert says more are paused', spam.text.includes('More alerts are paused'), true);
  check('under the cap', spamAlertDecision(1), { send: true, isLast: false });
  check('at the cap', spamAlertDecision(SPAM_ALERTS_PER_HOUR), { send: true, isLast: true });
  check('over the cap', spamAlertDecision(SPAM_ALERTS_PER_HOUR + 1), { send: false, isLast: false });
  check('uncountable still sends', spamAlertDecision(null), { send: true, isLast: false });
}

console.log('\n--- admin list ---');
check('page parses', parseRedemptionsPage({ page: '3' }), 3);
for (const page of [undefined, '', '0', '-1', '1.5', 'abc', '1e9', ['2', '3']]) {
  check(`page ${JSON.stringify(page)} gives 1`, parseRedemptionsPage({ page }), 1);
}
check('details are read', redemptionDetails({ redemptionCode: 'A', whatnotOrderNumber: 'B' }), { redemptionCode: 'A', whatnotOrderNumber: 'B' });
for (const bad of [null, [], {}, 'x', { redemptionCode: 5, whatnotOrderNumber: {} }]) {
  check(`malformed details ${JSON.stringify(bad)}`, redemptionDetails(bad), { redemptionCode: null, whatnotOrderNumber: null });
}
check('status sent', emailStatusLabel(true, null), 'Sent');
check('status spam', emailStatusLabel(false, 'spam-suspected: too-fast'), 'Flagged as spam (too-fast)');
check('status failed', emailStatusLabel(false, 'ResponseError 503'), 'Not sent (ResponseError 503)');
check('status is not doubled', emailStatusLabel(false, 'not sent: ADMIN_EMAIL is not configured'), 'Not sent (ADMIN_EMAIL is not configured)');
check('status missing', emailStatusLabel(false, null), 'Not recorded');
check('dates are Eastern', formatEastern(new Date('2026-12-31T01:55:00Z')).replace(/\s/g, ' '), 'Dec 30, 2026, 8:55 PM ET');

asyncChecks()
  .catch((err) => {
    failures++;
    console.error(err);
  })
  .finally(() => {
    console.log(`\n${failures === 0 ? 'ALL PASS' : `${failures} FAILED`}`);
    process.exit(failures === 0 ? 0 : 1);
  });
