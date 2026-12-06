import qrAmounts from './qr-amounts.json';

// Site switches and payment details.
//
// Payment details live here, in code, and never in the admin. Anyone who can edit content
// in the admin still can't change where donations go.

export const SITE = {
  // true = yellow draft bar, highlighted placeholders, hidden from search engines.
  // Set to false at launch.
  draft: true,
  url: 'https://kindanimalsanctuary.com',
};

export const PAYMENTS = {
  // false = the numbers below are highlighted in draft mode until Kind confirms them.
  // Confirmed: Kind posts this PromptPay number and SCB account on Instagram.
  confirmed: true,
  promptpay: '0614033216',
  promptpayDisplay: '061-403-3216',
  bankAccount: '1742150947',
  bankAccountDisplay: '174-2-150-947',
  bank: { en: 'Siam Commercial Bank (SCB)', th: 'ไทยพาณิชย์ (SCB)' },
  accountName: { en: 'Ms. Marion Khanitha Sommer', th: 'น.ส. <<มารีออน>> <<คานิตา>> <<ซอมเม่อร์>>' },
  paypalEmail: 'marionsommer301282@hotmail.com',
  wiseTag: 'kanitas9',
  wiseUrl: 'https://wise.com/pay/me/kanitas9',
  // Used only for the "about $" hints next to baht amounts.
  thbPerUsd: 33.5,
  // Amounts that have a QR image in /public/qr (0 = donor types the amount). Written by
  // scripts/make-qr.mjs before every build, from the PromptPay number above and the site's amounts.
  qrAmounts: qrAmounts as number[],
};
