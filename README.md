# ALIP AI TRADER v0.5 — rule-based signal terminal

## Included
- Biquote XAUUSD quote and M5/M15/H1 candle history.
- EMA 9/21/50 multi-timeframe trend comparison.
- M15 EMA, RSI(14), MACD histogram and ATR(14).
- Confirmed five-candle swing pivots, HH/HL/LH/LL structure, indicative support/resistance and close-through breakout/breakdown flag.
- Direction-aware checklist: RSI, MACD and candle checks must support the current M15 direction to pass.
- Simple account-cent risk amount calculator. It does not calculate lot size.
- WAIT-only execution lock until feed pricing and contract specifications are verified against CXM XAUUSDc.
- Refreshes every 60 seconds.

## Important limitations
- Deterministic rule-based indicators, not a machine-learning predictive AI.
- Biquote quotes previously displayed upstream ScoreCM.com and have not been calibrated against CXM XAUUSDc.
- Support/resistance and market structure are indicative calculations from provider candles, not guarantees.
- Breakout/breakdown detection is a close-through flag only; it does not claim a retest has completed.
- Risk calculator assumes 100 USC = 1 USD and is informational. Lot size, tick value, contract size, margin and broker volume rules remain unverified.
- No actionable entry/SL/TP, push notifications, server scheduler, or broker execution is enabled.
- Never place private API keys in browser JavaScript.
