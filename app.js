const API="https://biquote.io/api";
const $=id=>document.getElementById(id);
const fmt=(n,d=3)=>Number.isFinite(Number(n))?Number(n).toFixed(d):"—";
function ema(values,period){if(values.length<period)return null;let k=2/(period+1),v=values.slice(0,period).reduce((a,b)=>a+b,0)/period;for(let i=period;i<values.length;i++)v=values[i]*k+v*(1-k);return v;}
function rsi(values,p=14){if(values.length<=p)return null;let g=0,l=0;for(let i=values.length-p;i<values.length;i++){let d=values[i]-values[i-1];if(d>0)g+=d;else l-=d;}if(l===0)return 100;let rs=(g/p)/(l/p);return 100-100/(1+rs);}
function atr(bars,p=14){if(bars.length<=p)return null;let trs=[];for(let i=1;i<bars.length;i++){let b=bars[i],prev=bars[i-1];trs.push(Math.max(b.high-b.low,Math.abs(b.high-prev.close),Math.abs(b.low-prev.close)));}return trs.slice(-p).reduce((a,b)=>a+b,0)/p;}
function emaSeries(v,p){let out=Array(v.length).fill(null);if(v.length<p)return out;let k=2/(p+1),e=v.slice(0,p).reduce((a,b)=>a+b,0)/p;out[p-1]=e;for(let i=p;i<v.length;i++){e=v[i]*k+e*(1-k);out[i]=e;}return out;}
function macdHist(c){let fast=emaSeries(c,12),slow=emaSeries(c,26);let line=fast.map((v,i)=>v===null||slow[i]===null?null:v-slow[i]);let clean=line.filter(v=>v!==null);let sig=ema(clean,9);return clean.length?clean[clean.length-1]-sig:null;}
function checklist(items){$("checks").innerHTML=items.map(([name,ok,detail])=>`<div class="check">${name}<b>${ok?"PASS":"NO"}</b><div>${detail}</div></div>`).join("");}
async function getJson(url){let r=await fetch(url,{cache:"no-store"});if(!r.ok)throw Error(`HTTP ${r.status}`);return r.json();}
function normalizeBars(data){
 return (data.bars||[]).filter(b=>[b.open,b.high,b.low,b.close].every(v=>Number.isFinite(Number(v))))
  .map(b=>({open:+b.open,high:+b.high,low:+b.low,close:+b.close,openTime:b.openTime,isOpen:!!b.isOpen}))
  .sort((a,b)=>Date.parse(a.openTime)-Date.parse(b.openTime));
}
function timeframeBias(bars){
 const closed=bars.filter(b=>!b.isOpen),c=closed.map(b=>b.close);
 if(closed.length<55)return {bias:"INSUFFICIENT DATA",count:closed.length};
 const e9=ema(c,9),e21=ema(c,21),e50=ema(c,50);
 return {bias:e9>e21&&e21>e50?"BULLISH":e9<e21&&e21<e50?"BEARISH":"MIXED",count:closed.length};
}
async function refresh(){
 $("signal").textContent="WAIT";$("reason").textContent="Fetching quote and M15 history…";
 try{
  const [q,data,m5Result,h1Result]=await Promise.all([
   getJson(`${API}/XAUUSD?allowStale=true`),
   getJson(`${API}/XAUUSD/ohlc?interval=15m&limit=200`),
   getJson(`${API}/XAUUSD/ohlc?interval=5m&limit=100`).then(x=>({ok:true,data:x})).catch(e=>({ok:false,error:e.message})),
   getJson(`${API}/XAUUSD/ohlc?interval=1h&limit=100`).then(x=>({ok:true,data:x})).catch(e=>({ok:false,error:e.message}))
  ]);
  const bars=normalizeBars(data);
  const m5=m5Result.ok?timeframeBias(normalizeBars(m5Result.data)):{bias:"UNAVAILABLE"};
  const m15=timeframeBias(bars);
  const h1=h1Result.ok?timeframeBias(normalizeBars(h1Result.data)):{bias:"UNAVAILABLE"};
  $("tf5").textContent=m5.bias;$("tf15").textContent=m15.bias;$("tf60").textContent=h1.bias;
  const aligned=(m5.bias===m15.bias&&m15.bias===h1.bias&&(m15.bias==="BULLISH"||m15.bias==="BEARISH"));
  $("tfAlign").textContent=aligned?"ALIGNED":"NOT ALIGNED";
  $("tfNote").textContent=aligned?"All three timeframe EMA trends agree. This is informational only; CXM price validation is still required.":"Timeframes disagree or one feed is unavailable. No actionable signal is enabled.";
  const stamp=Date.parse(q.timestamp||q.lastQuoteAt||"");const age=Number.isFinite(stamp)?Math.max(0,Math.floor((Date.now()-stamp)/1000)):Infinity;
  const bid=+q.bid,ask=+q.ask,mid=Number.isFinite(+q.mid)?+q.mid:(bid+ask)/2;
  $("price").textContent=fmt(mid);$("bid").textContent=fmt(bid);$("ask").textContent=fmt(ask);$("spread").textContent=fmt(q.spread);$("age").textContent=Number.isFinite(age)?age+"s":"Unknown";
  $("source").textContent=`Source: ${q.source||"Unknown"} · ${q.timestamp||"No timestamp"}`;
  const marketOpen=String(q.marketState||"").toLowerCase()==="open";
  const fresh=age<=60&&!q.stale&&Number.isFinite(mid);
  $("marketState").textContent=marketOpen&&fresh?"LIVE QUOTE · DATA FRESH":!marketOpen?"MARKET CLOSED · LAST KNOWN PRICE":"STALE DATA · WAIT";
  $("dot").style.background=marketOpen&&fresh?"#55d995":"#e2b85f";
  $("feedMeta").textContent=marketOpen&&fresh?"Fresh provider quote received. Broker calibration still required.":"No actionable signal from stale or closed-market data.";
  $("barCount").textContent=bars.length;
  $("candleStatus").textContent=`${bars.length} M15 bars received · sorted oldest to newest`;
  const closed=bars.filter(b=>!b.isOpen);const closes=closed.map(b=>b.close);
  if(closed.length<60)throw Error(`Need at least 60 closed M15 candles; received ${closed.length}.`);
  const e9=ema(closes,9),e21=ema(closes,21),e50=ema(closes,50),rv=rsi(closes,14),av=atr(closed,14),mh=macdHist(closes);
  $("rsi").textContent=fmt(rv,1);$("ema").textContent=`${fmt(e9)} / ${fmt(e21)}`;$("macd").textContent=fmt(mh,4);$("atr").textContent=fmt(av,3);
  const bullish=e9>e21&&e21>e50,bearish=e9<e21&&e21<e50;
  const macdUp=mh>0,macdDown=mh<0,rsiBull=rv>=50&&rv<=68,rsiBear=rv<=50&&rv>=32;
  const last=closed[closed.length-1],prev=closed[closed.length-2];
  const bullCandle=last.close>last.open&&last.close>prev.high;
  const bearCandle=last.close<last.open&&last.close<prev.low;
  const bias=bullish?"BULLISH":bearish?"BEARISH":"MIXED";$("bias").textContent=bias;
  const buyScore=(bullish?30:0)+(macdUp?20:0)+(rsiBull?20:0)+(bullCandle?30:0);
  const sellScore=(bearish?30:0)+(macdDown?20:0)+(rsiBear?20:0)+(bearCandle?30:0);
  const side=buyScore>=sellScore?"BUY":"SELL",score=Math.max(buyScore,sellScore);
  checklist([
   ["EMA 9 / 21 / 50 alignment",bullish||bearish,bias],
   ["RSI 14 momentum",rsiBull||rsiBear,fmt(rv,1)],
   ["MACD histogram",macdUp||macdDown,fmt(mh,4)],
   ["Closed-candle confirmation",bullCandle||bearCandle,last.close>last.open?"Last closed candle bullish":"Last closed candle bearish"],
   ["Sufficient history",closed.length>=60,`${closed.length} closed candles`],
   ["Fresh open-market quote",marketOpen&&fresh,`Quote age ${Number.isFinite(age)?age+"s":"unknown"}`]
  ]);
  $("confidence").textContent=`${score} / 100`;
  $("signal").textContent="WAIT";$("signal").style.color="#f5c66b";
  $("reason").textContent=score>=80?`${side} setup candidate detected (${score}/100), but not an actionable broker signal.`:`No high-score setup. Current directional bias: ${bias}.`;
  $("entry").textContent=$("sl").textContent=$("tp1").textContent=$("tp2").textContent="LOCKED";
  $("lockReason").textContent="Actionable entry / SL / TP remain locked: Biquote upstream ScoreCM pricing has not been calibrated against CXM XAUUSDc.";
 }catch(e){
  $("signal").textContent="WAIT";$("reason").textContent=e.message;$("confidence").textContent="— / 100";
  $("lockReason").textContent="No actionable levels are available. Fix the data/history issue and validate the feed first.";
  checklist([["Market data / indicators",false,e.message]]);
 }
}
$("refresh").addEventListener("click",refresh);refresh();setInterval(refresh,60000);