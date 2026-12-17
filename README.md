# ALIP AI TRADER MAX v1.0 — rule-based signal terminal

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


## Signal history & paper performance (v0.5.1)
- Locally stores watch-candidate snapshots only when score is at least 80, quote is fresh, market is open, and M5/M15/H1 trends align.
- Candidate snapshots are deduplicated by candle timestamp and side.
- User manually marks each reviewed candidate WIN, LOSS or BREAK EVEN.
- Win rate is calculated only from manually reviewed WIN/LOSS outcomes; break-even is excluded.
- Data is stored in this browser/device localStorage and is not synced across devices or backed up.
- This journal is not broker-connected and does not prove actual fills, P/L, risk-adjusted returns, profit factor or drawdown.


## MAX v1.0 release
- Adds M1 candle feed and M1 EMA trend readout alongside M5/M15/H1.
- Adds a 12-second timeout to feed requests to reduce indefinite loading when an upstream endpoint hangs.
- Keeps M5/M15/H1 as the directional alignment gate; M1 is a fast context readout and does not independently authorize a candidate.
- Preserves WAIT-only mode, the CXM XAUUSDc validation lock, manual paper journal, and no broker execution.
- Economic-news calendar is not connected in this release. Check a reliable economic calendar manually and avoid opening trades around high-impact releases.
