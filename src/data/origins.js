// Stripe's private payment links and previous rehearsal emails return here.
// Keep this host available while those links exist.
export const PREVIEW_ORIGIN = 'https://lectorlab.nicolasrp432.workers.dev';

// Deploy only after the custom domain has working DNS and TLS.
// Never derive email or Stripe redirect links from user-supplied headers.
export const STORE_ORIGIN = 'https://lectorlab.space';
