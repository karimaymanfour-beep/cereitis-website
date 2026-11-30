/** Cookie consent for third-party embeds (TradingView). Stored in this browser only. */
export type Consent = 'granted' | 'denied';

const KEY = 'ceteris-consent';
const EVENT = 'ceteris:consent';

export function getConsent(): Consent | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

export function setConsent(value: Consent) {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    /* storage blocked: the choice lasts for this page view only */
  }
  window.dispatchEvent(new CustomEvent<Consent>(EVENT, { detail: value }));
}

export function onConsentChange(cb: (value: Consent) => void) {
  window.addEventListener(EVENT, (e) => cb((e as CustomEvent<Consent>).detail));
}
