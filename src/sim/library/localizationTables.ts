export type LocaleCode = 'en-US' | 'en-GB' | 'hi-IN';

export interface LocalizedStrings {
  locale: LocaleCode;
  pulseReady: string;
  stealthHidden: string;
  relayLinked: string;
  chamberCleared: string;
  expeditionFloorPrefix: string;
}

const LOCALE_TABLE: Record<LocaleCode, LocalizedStrings> = {
  'en-US': {
    locale: 'en-US',
    pulseReady: 'Acoustic Pulse Ready',
    stealthHidden: 'Concealed in Shadow / Moss',
    relayLinked: 'Relay Chain Synchronized',
    chamberCleared: 'Chamber Resonance Stabilized',
    expeditionFloorPrefix: 'Expedition Depth',
  },
  'en-GB': {
    locale: 'en-GB',
    pulseReady: 'Acoustic Pulse Ready',
    stealthHidden: 'Concealed in Shadow & Moss',
    relayLinked: 'Relay Chain Synchronised',
    chamberCleared: 'Chamber Resonance Stabilised',
    expeditionFloorPrefix: 'Expedition Depth',
  },
  'hi-IN': {
    locale: 'hi-IN',
    pulseReady: 'ध्वनि पल्स तैयार (Acoustic Pulse Ready)',
    stealthHidden: 'छाया व काई में छिपा हुआ (Stealth Active)',
    relayLinked: 'रिले श्रृंखला समकालित (Relay Linked)',
    chamberCleared: 'कक्ष प्रतिध्वनि स्थिर (Chamber Cleared)',
    expeditionFloorPrefix: 'अभियान गहराई (Depth)',
  },
};

export function getLocalizedStrings(locale: LocaleCode = 'en-US'): LocalizedStrings {
  return LOCALE_TABLE[locale] ?? LOCALE_TABLE['en-US'];
}

export function formatDepthLabel(depth: number, locale: LocaleCode = 'en-US'): string {
  const strings = getLocalizedStrings(locale);
  const safeDepth = Math.max(1, Math.floor(depth));
  return `${strings.expeditionFloorPrefix} ${safeDepth}`;
}

export function formatTurnCounter(turn: number, parTurns: number): string {
  const safeTurn = Math.max(0, Math.floor(turn));
  const safePar = Math.max(1, Math.floor(parTurns));
  const delta = safeTurn - safePar;
  if (delta <= 0) return `Turn ${safeTurn}/${safePar} (Under Par)`;
  return `Turn ${safeTurn}/${safePar} (+${delta} Over)`;
}
