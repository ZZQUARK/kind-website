// Makes a PromptPay QR image for every amount the site offers, before each build.
// Amounts come from the donate buttons, the gift tags and every appeal, so a new appeal
// with a new amount (say ฿390) gets its own QR with the amount already filled in.
// Output: public/qr/<amount>.png (0 = donor types the amount), public/qr/payloads.json,
// and src/config/qr-amounts.json, which the site reads to know which QR images exist.
import fs from 'node:fs';
import generatePayload from 'promptpay-qr';
import QRCode from 'qrcode';

const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');

const site = read('src/config/site.ts');
const promptpay = (site.match(/promptpay:\s*'(\d{10})'/) || [])[1];
if (!promptpay) throw new Error('PromptPay number not found in src/config/site.ts');

const chips = JSON.parse(read('src/config/amounts.json')).chips;
const home = JSON.parse(read('src/content/home.json'));
const appeals = JSON.parse(read('src/content/appeals.json'));
const amounts = new Set([0, ...chips, ...home.gifts.tags.map((t) => t.amount), ...appeals.map((a) => a.amount)]);
const list = [...amounts].filter((a) => Number.isInteger(a) && a >= 0).sort((a, b) => a - b);

fs.mkdirSync(new URL('public/qr/', root), { recursive: true });
const payloads = {};
for (const amount of list) {
  const payload = amount ? generatePayload(promptpay, { amount }) : generatePayload(promptpay, {});
  payloads[amount] = payload;
  await QRCode.toFile(new URL(`public/qr/${amount}.png`, root).pathname, payload, {
    errorCorrectionLevel: 'M',
    margin: 3,
    width: 640,
    color: { dark: '#1f2a44', light: '#ffffff' },
  });
}
fs.writeFileSync(new URL('public/qr/payloads.json', root), JSON.stringify(payloads, null, 2) + '\n');
fs.writeFileSync(new URL('src/config/qr-amounts.json', root), JSON.stringify(list) + '\n');
console.log(`PromptPay QR images for ${list.length} amounts: ${list.join(', ')}`);
