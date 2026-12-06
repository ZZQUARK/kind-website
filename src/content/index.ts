// Where pages get their content.
// For now it comes from the JSON files in this folder. Once the Sanity project exists,
// these functions fetch the same shapes from Sanity at build time instead, and nothing
// in the pages has to change.

import settingsJson from './settings.json';
import homeJson from './home.json';
import appealsJson from './appeals.json';
import type { Settings, Home, Appeal } from './types';

export async function getSettings(): Promise<Settings> {
  return settingsJson as Settings;
}

export async function getHome(): Promise<Home> {
  return homeJson as Home;
}

/** Every appeal, in display order (live, done and hidden). */
export async function getAppeals(): Promise<Appeal[]> {
  return [...(appealsJson as Appeal[])].sort((a, b) => a.order - b.order);
}

/** Appeals shown on the site right now, in display order. */
export async function getLiveAppeals(): Promise<Appeal[]> {
  return (await getAppeals()).filter((a) => a.status === 'live');
}
