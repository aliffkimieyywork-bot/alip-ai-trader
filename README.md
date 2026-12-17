# ALIP AI TRADER v0.3 — rule-based signal engine

## Included
- XAUUSD provider quote and M15 candle fetch.
- EMA 9/21/50, RSI(14), MACD histogram, ATR(14).
- Transparent M15 directional setup score (0–100).
- WAIT-only execution lock until the provider is calibrated against CXM XAUUSDc.
- Refreshes every 60 seconds.

## Data requirements
The app requests up to 200 M15 bars and requires at least 60 closed candles. If the provider does not return enough history, it will show WAIT with an explanatory message.

## Important limitations
- This is a deterministic rule-based technical indicator engine, not a machine-learning predictive AI.
- Biquote quotes in the user's test were sourced from ScoreCM.com and were not calibrated against CXM XAUUSDc.
- No actionable entry/SL/TP is generated while broker calibration is unverified.
- No background push notifications, server-side scheduler, or broker execution is implemented.
- No API secrets are required in this static frontend. Do not place private API keys in browser JavaScript.
