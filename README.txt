ALIP AI TRADER v0.3.1 PATCH

Replace ONLY app.js in the GitHub repository with this app.js.
Reason: Biquote OHLC was observed returning newest-first bars, while v0.3 indicator calculations require oldest-to-newest. This patch sorts bars chronologically before calculating EMA, RSI, MACD and ATR.

After commit, wait for Netlify deployment and hard-refresh the dashboard.
Signal entries remain locked pending CXM XAUUSDc broker feed validation.
