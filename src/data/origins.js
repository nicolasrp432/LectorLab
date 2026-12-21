// Stripe's private payment links and previous rehearsal emails return here.
// Keep this host available while those links exist.
export const PREVIEW_ORIGIN = 'https://lectorlab.nicolasrp432.workers.dev';

// Set to the exact HTTPS origin only after DNS and TLS are active.
// Never derive email or Stripe redirect links from user-supplied headers.
export const STORE_ORIGIN = PREVIEW_ORIGIN;
