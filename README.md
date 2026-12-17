# ALIP AI TRADER v0.2 — market-data test dashboard

Static mobile PWA frontend that reads Biquote public XAUUSD endpoints:
- GET https://biquote.io/api/XAUUSD?allowStale=true
- GET https://biquote.io/api/XAUUSD/ohlc?interval=15m&limit=8

The app displays bid/ask/mid, spread, source, timestamp, quote age and M15 bars. It treats quotes older than 60 seconds as stale and does not generate trade signals.

Important:
- Biquote source is upstream ScoreCM.com in the observed sample, not CXM.
- This is not a broker feed validation or trading signal engine.
- No push notification or broker execution is implemented.
- The Twelve Data key is not used by this version and should not be exposed in client code.
