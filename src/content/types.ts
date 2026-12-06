// The content model. These shapes become the document types in the Sanity admin at /admin,
// so what Kind edits there maps one to one onto what's on the page.
// Every text field holds both languages side by side: { en, th }.

import type { L, LList } from '../lib/text';

/** A photo. `src` is empty until Kind adds one; `note` says which photo goes there. */
export type Photo = { src?: string; alt: L; note: L };

export type Settings = {
  notice: { show: boolean; text: L };
  contact: {
    line: string;
    lineHandle: string;
    phone: string;
    phoneDisplay: string;
    email: string;
    address: L;
    maps: string;
  };
  instagram: { en: string; th: string };
  tiktok: string;
  social: { label: L; url: string }[];
  foundation: L;
};

/**
 * An appeal: one ask, the way Kind posts it on Instagram. One shape covers every kind of ask:
 *   monthly  a standing monthly gift, counted in people (foster parents: ฿390 a month, 200 people)
 *   goal     a money target (wheelchairs: ฿170,000)
 *   items    things to send or pay for, counted in their own unit (snake net: 700 m)
 * Each live appeal gets a card on the homepage and its own page at /th/give/<id>/ and /en/give/<id>/,
 * which is the link to put in the Instagram post or story.
 */
export type Appeal = {
  id: string; // the web address: /th/give/snake-net/
  kind: 'monthly' | 'goal' | 'items';
  status: 'live' | 'done' | 'hidden';
  order: number; // lower shows first; the first live appeal is shown large on the homepage
  urgent: boolean;
  title: L;
  shortName: L; // used in "Giving to: ..." and the PayPal item name
  summary: L; // one or two sentences for the card
  story: LList; // paragraphs for the appeal's own page
  photo: Photo;
  instagram?: string; // the Instagram post this came from
  amount: number; // amount picked when someone chooses this appeal (baht)
  unitPrice?: L; // "฿24,000 buys one fitted wheelchair"
  progress?: { current: number; target: number; unit: L; money: boolean; toConfirm: boolean };
  monthly?: { how: L }; // how to give every month
  items?: { what: L; sendTo: L }; // what to send, and where
  match?: { on: boolean; cap: number; text: L };
};

export type GiftTag = { amount: number; what: L; appeal?: string };
export type AnimalGroup = { name: L; origin: L; photo: Photo };
export type Note = { title: L; text: L; link?: { label: L; url: string } };

export type Home = {
  meta: { title: L; description: L };
  hero: { lines: LList; intro: L; photo: Photo; cta: L; secondary: L };
  sticky: L;
  appeals: { heading: L; intro: L };
  gifts: { heading: L; intro: L; tags: GiftTag[]; any: L };
  give: { heading: L; intro: L; notes: Note[] };
  meet: { heading: L; intro: L; groups: AnimalGroup[] };
  story: { heading: L; paragraphs: LList; quote: L; photo: Photo };
  help: { heading: L; items: Note[] };
};
