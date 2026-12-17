# ALIP AI TRADER — starter PWA

This is a mobile-friendly installable web-app starter. It is **not a live trading signal service**.

## Included
- Responsive dashboard for iPhone and desktop
- Signal display placeholders (WAIT)
- Browser notification permission prompt
- PWA manifest and service worker

## Required before live use
1. Choose and connect a licensed/reliable XAUUSD market-data provider.
2. Build a server-side analysis engine with tested signal rules and stale-data checks.
3. Add a push-notification service (Web Push with VAPID) and subscription storage.
4. Host over HTTPS and configure the iOS Home Screen installation flow.
5. Validate CXM Standard Cent contract size, tick value, volume step and stop-level before showing position sizing.

Do not put API keys in browser JavaScript. Never treat a demo signal as executable trading advice.
