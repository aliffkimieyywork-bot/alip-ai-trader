const API="https://biquote.io/api";
const $=id=>document.getElementById(id);
const fmt=(n,d=3)=>Number.isFinite(Number(n))?Number(n).toFixed(d):"—";
function ema(values,period){if(values.length<period)return null;let k=2/(period+1),v=values.slice(0,period).reduce((a,b)=>a+b,0)/period;for(let i=period;i<values.length;i++)v=values[i]*k+v*(1-k);return v;}
function rsi(values,p=14){if(values.length<=p)return null;let g=0,l=0;for(let i=values.length-p;i<values.length;i++){let d=values[i]-values[i-1];if(d>0)g+=d;else l-=d;}if(l===0)return 100;let rs=(g/p)/(l/p);return 100-100/(1+rs);}
function atr(bars,p=14){if(bars.length<=p)return null;let trs=[];for(let i=1;i<bars.length;i++){let b=bars[i],prev=bars[i-1];trs.push(Math.max(b.high-b.low,Math.abs(b.high-prev.close),Math.abs(b.low-prev.close)));}return trs.slice(-p).reduce((a,b)=>a+b,0)/p;}
function emaSeries(v,p){let out=Array(v.length).fill(null);if(v.length<p)return out;let k=2/(p+1),e=v.slice(0,p).reduce((a,b)=>a+b,0)/p;out[p-1]=e;for(let i=p;i<v.length;i++){e=v[i]*k+e*(1-k);out[i]=e;}return out;}
function macdHist(c){let fast=emaSeries(c,12),slow=emaSeries(c,26);let line=fast.map((v,i)=>v===null||slow[i]===null?null:v-slow[i]);let clean=line.filter(v=>v!==null);let sig=ema(clean,9);return clean.length?clean[clean.length-1]-sig:null;}
function pivots(bars){
 const highs=[],lows=[];
 for(let i=2;i<bars.length-2;i++){
  const b=bars[i],w=bars.slice(i-2,i+3);
  if(w.every(x=>b.high>=x.high)&&w.some(x=>b.high>x.high))highs.push({price:b.high,index:i});
  if(w.every(x=>b.low<=x.low)&&w.some(x=>b.low<x.low))lows.push({price:b.low,index:i});
 }
 return {highs,lows};
}
function marketStructure(bars){
 const p=pivots(bars),h=p.highs.slice(-2),l=p.lows.slice(-2);
 let structure="RANGE / UNCLEAR";
 if(h.length===2&&l.length===2){
  if(h[1].price>h[0].price&&l[1].price>l[0].price)structure="HH + HL · BULLISH";
  else if(h[1].price<h[0].price&&l[1].price<l[0].price)structure="LH + LL · BEARISH";
  else structure="MIXED STRUCTURE";
 }
 const last=bars[bars.length-1],prev=bars[bars.length-2];
 const priorHigh=h.length?h[h.length-1].price:null,priorLow=l.length?l[l.length-1].price:null;
 let event="NONE";
 if(priorHigh!==null&&last.close>priorHigh&&prev.close<=priorHigh)event="BULLISH BREAKOUT";
 else if(priorLow!==null&&last.close<priorLow&&prev.close>=priorLow)event="BEARISH BREAKDOWN";
 return {structure,high:h.length?h[1].price:null,low:l.length?l[1].price:null,resistance:p.highs.length?p.highs[p.highs.length-1].price:null,support:p.lows.length?p.lows[p.lows.length-1].price:null,event};
}
function updateRisk(){
 const bal=Math.max(0,Number($("balance").value)||0),pct=Math.max(0,Number($("riskPct").value)||0),risk=bal*pct/100;
 $("riskCash").textContent=risk.toFixed(2)+" USC";
 $("riskUsd").textContent="$"+(risk/100).toFixed(2);
}

const SETTINGS_KEY="alip_terminal_settings_v1";
const DEFAULT_SETTINGS={maxQuoteAge:30,minScalpScore:80,refreshSeconds:30,maxCandleRange:2.5,riskPct:0.5,accountMode:"cent",soundAlerts:"off",maxSpread:0.5,dailyLossLimit:2,maxDailyTrades:5,sessionFilter:"all",newsResume:30};
let refreshTimer=null;
function loadTerminalSettings(){
 let saved={};try{saved=JSON.parse(localStorage.getItem(SETTINGS_KEY)||"{}")||{};}catch(e){}
 const cfg={...DEFAULT_SETTINGS,...saved};
 Object.entries(cfg).forEach(([k,v])=>{const el=$(k);if(el)el.value=String(v);});
 $("balance").value=$("balance").value||"1600";
 updateRisk();
}
function saveTerminalSettings(){
 const cfg={};Object.keys(DEFAULT_SETTINGS).forEach(k=>{const el=$(k);if(el)cfg[k]=el.value;});
 cfg.maxQuoteAge=Math.max(5,Math.min(300,Number(cfg.maxQuoteAge)||30));
 cfg.minScalpScore=Math.max(80,Math.min(100,Number(cfg.minScalpScore)||80));
 cfg.refreshSeconds=[15,30,60].includes(Number(cfg.refreshSeconds))?Number(cfg.refreshSeconds):30;
 cfg.maxCandleRange=Math.max(0.5,Math.min(3,Number(cfg.maxCandleRange)||2.5));
 cfg.riskPct=Math.max(0.1,Math.min(2,Number(cfg.riskPct)||0.5));
 cfg.maxSpread=Math.max(0.01,Number(cfg.maxSpread)||0.5);
 cfg.dailyLossLimit=Math.max(0.5,Math.min(10,Number(cfg.dailyLossLimit)||2));
 cfg.maxDailyTrades=Math.max(1,Math.min(20,Number(cfg.maxDailyTrades)||5));
 try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(cfg));$("settingsStatus").textContent="All settings saved on this device."; }catch(e){$("settingsStatus").textContent="Unable to save settings in this browser.";}
 updateRisk();scheduleRefresh();
}
function scheduleRefresh(){
 if(refreshTimer)clearInterval(refreshTimer);
 const secs=Math.max(15,Math.min(60,Number($("refreshSeconds").value)||30));
 refreshTimer=setInterval(refresh,secs*1000);
}
function wireTerminalSettings(){
 $("saveTerminalSettings").addEventListener("click",saveTerminalSettings);
 $("resetTerminalSettings").addEventListener("click",()=>{if(confirm("Reset all ALIP terminal settings to safe defaults?")){localStorage.removeItem(SETTINGS_KEY);loadTerminalSettings();$("settingsStatus").textContent="Safe defaults restored.";scheduleRefresh();}});
}

const HISTORY_KEY="alip_ai_trader_signal_history_v1";
const DAILY_KEY="alip_ai_trader_daily_v1";
let lastNotifiedScalp="";
let latestProviderQuote=null;
const CAL_KEY="alip_cxm_manual_samples_v1";
function localParts(){const d=new Date();return {hour:Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kuala_Lumpur",hour:"2-digit",hourCycle:"h23"}).format(d)),minute:Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kuala_Lumpur",minute:"2-digit"}).format(d)),day:new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kuala_Lumpur"}).format(d)};}
function sessionAllowed(){const h=localParts().hour,s=$("sessionFilter")?.value||"all";if(s==="london")return h>=15&&h<23;if(s==="newyork")return h>=20||h<5;if(s==="overlap")return h>=20&&h<23;return true;}
function dailyStats(){const day=localParts().day,items=readHistory().filter(x=>x.day===day),losses=items.filter(x=>x.outcome==="LOSS").length,lossPct=losses*(Number($("riskPct").value)||1);return {count:items.length,lossPct,limit:Number($("dailyLossLimit").value)||2,max:Number($("maxDailyTrades").value)||5};}
function newsPaused(){const until=Number(localStorage.getItem("alip_news_pause_until")||0);return Date.now()<until;}
function notifyScalp(s){if(s.side==="WAIT"||!s.entry)return;const key=s.side+":"+s.entry;if(key===lastNotifiedScalp)return;lastNotifiedScalp=key;try{if("Notification"in window&&Notification.permission==="granted")new Notification("ALIP scalping watch",{body:s.side+" setup · paper only · trigger "+fmt(s.entry),icon:"./icon.svg"});}catch(e){console.warn("Notification unavailable",e);}}

function readCalibration(){try{return JSON.parse(localStorage.getItem(CAL_KEY)||"[]");}catch(e){return [];}}
function renderCalibration(){
 const items=readCalibration(),valid=items.filter(x=>Number.isFinite(x.midDiff)&&Number.isFinite(x.spreadDiff));
 $("calCount").textContent=valid.length;
 $("calAvg").textContent=valid.length?fmt(valid.reduce((a,x)=>a+x.midDiff,0)/valid.length,3):"—";
 $("calMax").textContent=valid.length?fmt(Math.max(...valid.map(x=>x.midDiff)),3):"—";
 $("calSpread").textContent=valid.length?fmt(valid.reduce((a,x)=>a+x.spreadDiff,0)/valid.length,3):"—";
 $("calLast").textContent=valid.length?new Date(valid[0].time).toLocaleTimeString():"—";
 $("calStatus").textContent="NOT VERIFIED";
 $("calNote").textContent=valid.length
  ? "Collected "+valid.length+" manual comparison(s). Differences are descriptive only; sample timing, slippage, contract specs and execution conditions are not independently verified. Signal levels remain locked."
  : "No samples yet. Enter the simultaneous CXM MT5 BID/ASK and record a sample. This is a manual diagnostic only; it never unlocks signals.";
}
function recordCxmSample(){
 const bid=Number($("cxmBid").value),ask=Number($("cxmAsk").value),q=latestProviderQuote;
 if(!Number.isFinite(bid)||!Number.isFinite(ask)||bid<=0||ask<bid){$("calNote").textContent="Masukkan CXM BID dan ASK yang sah (ASK mesti sama atau lebih tinggi daripada BID).";return;}
 if(!q||!Number.isFinite(q.bid)||!Number.isFinite(q.ask)){$("calNote").textContent="Provider quote belum tersedia. Tekan Refresh dan cuba semula.";return;}
 const qAge=Date.now()-q.time;
 if(qAge>10000){$("calNote").textContent="Provider quote lebih 10 saat. Refresh dahulu supaya perbandingan lebih hampir serentak.";return;}
 const item={time:new Date().toISOString(),cxmBid:bid,cxmAsk:ask,providerBid:q.bid,providerAsk:q.ask,midDiff:Math.abs(((bid+ask)/2)-((q.bid+q.ask)/2)),spreadDiff:Math.abs((ask-bid)-(q.ask-q.bid)),providerAgeMs:qAge};
 const items=readCalibration();items.unshift(item);
 try{localStorage.setItem(CAL_KEY,JSON.stringify(items.slice(0,200)));}catch(e){$("calNote").textContent="Unable to save samples on this device.";return;}
 renderCalibration();
}
function wireCalibration(){
 $("recordCxm").addEventListener("click",recordCxmSample);
 $("clearCxm").addEventListener("click",()=>{if(confirm("Clear all CXM manual calibration samples on this device?")){localStorage.removeItem(CAL_KEY);renderCalibration();}});
 renderCalibration();
}

function wireScalpControls(){
 $("newsStart").addEventListener("click",()=>{const mins=Math.max(5,Math.min(180,Number($("newsResume").value)||30));localStorage.setItem("alip_news_pause_until",String(Date.now()+mins*60000));refresh();});
 $("notifyEnable").addEventListener("click",async()=>{if(!("Notification"in window)){$("notifyStatus").textContent="Notifications unsupported in this browser.";return;}const p=await Notification.requestPermission();$("notifyStatus").textContent="Notification permission: "+p+". Keep the app open for watch alerts.";});
 ["maxSpread","dailyLossLimit","maxDailyTrades","sessionFilter"].forEach(id=>$(id).addEventListener("change",refresh));
}
function readHistory(){try{return JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]");}catch(e){return [];}}
function saveHistory(items){try{localStorage.setItem(HISTORY_KEY,JSON.stringify(items.slice(0,100)));}catch(e){console.warn("History storage unavailable",e);}}
function renderHistory(){
 const items=readHistory(),closed=items.filter(x=>x.outcome),wins=closed.filter(x=>x.outcome==="WIN").length,losses=closed.filter(x=>x.outcome==="LOSS").length,be=closed.filter(x=>x.outcome==="BE").length;
 $("histTotal").textContent=items.length;
 $("histWins").textContent=wins;
 $("histLosses").textContent=losses;
 $("histWinRate").textContent=(wins+losses)>0?(wins/(wins+losses)*100).toFixed(1)+"%":"—";
 const list=$("signalHistory");
 if(!items.length){list.innerHTML='<div class="check">No candidates recorded yet. A candidate is logged only when score ≥80 and quote is fresh while market is open.</div>';return;}
 list.innerHTML=items.slice(0,12).map(x=>'<div class="check"><b>'+x.side+' · '+x.score+'/100</b><div>'+new Date(x.time).toLocaleString()+' · '+x.bias+' · '+x.price+'</div><div>Outcome: '+(x.outcome||"PENDING")+'</div>'+(x.outcome?'':'<div class="history-actions"><button type="button" data-history="'+x.id+'" data-outcome="WIN">WIN</button><button type="button" data-history="'+x.id+'" data-outcome="LOSS">LOSS</button><button type="button" data-history="'+x.id+'" data-outcome="BE">BREAK EVEN</button></div>')+'</div>').join("");
}
function recordCandidate(candidate){
 const items=readHistory();
 if(items.some(x=>x.id===candidate.id))return;
 items.unshift({...candidate,day:localParts().day,outcome:null});
 saveHistory(items);renderHistory();
}
function setOutcome(id,outcome){
 const items=readHistory(),item=items.find(x=>x.id===id);
 if(!item||item.outcome)return;
 item.outcome=outcome;item.reviewedAt=new Date().toISOString();
 saveHistory(items);renderHistory();
}
function checklist(items){$("checks").innerHTML=items.map(([name,ok,detail])=>`<div class="check">${name}<b>${ok?"PASS":"NO"}</b><div>${detail}</div></div>`).join("");}
async function getJson(url,timeoutMs=12000){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
 try{const r=await fetch(url,{cache:"no-store",signal:controller.signal});if(!r.ok)throw Error(`HTTP ${r.status}`);return await r.json();}
 catch(e){if(e.name==="AbortError")throw Error("Feed request timed out after 12 seconds.");throw e;}
 finally{clearTimeout(timer);}
}
function normalizeBars(data){
 return (data.bars||[]).filter(b=>[b.open,b.high,b.low,b.close].every(v=>Number.isFinite(Number(v))))
  .map(b=>({open:+b.open,high:+b.high,low:+b.low,close:+b.close,openTime:b.openTime,isOpen:!!b.isOpen}))
  .sort((a,b)=>Date.parse(a.openTime)-Date.parse(b.openTime));
}
function scalpAnalysis(bars,m5Bias,mid,fresh,marketOpen){
 const closed=bars.filter(b=>!b.isOpen),c=closed.map(b=>b.close);
 if(closed.length<55)return {side:"WAIT",reason:"Not enough closed M1 candles.",score:0};
 const e9=ema(c,9),e21=ema(c,21),a=atr(closed,14),last=closed.at(-1),prev=closed.at(-2);
 const recent=closed.slice(-6,-1);
 const swingLow=Math.min(...recent.map(x=>x.low)),swingHigh=Math.max(...recent.map(x=>x.high));
 const bullTrend=e9>e21&&m5Bias==="BULLISH",bearTrend=e9<e21&&m5Bias==="BEARISH";
 const bullPullback=bullTrend&&prev.low<=e9&&last.close>e9&&last.close>last.open;
 const bearPullback=bearTrend&&prev.high>=e9&&last.close<e9&&last.close<last.open;
 const side=bullPullback?"BUY":bearPullback?"SELL":"WAIT";
 const bodyRatio=Math.abs(last.close-last.open)/Math.max(last.high-last.low,0.000001);\n const closePosition=side==="BUY"?(last.close-last.low)/Math.max(last.high-last.low,0.000001):(last.high-last.close)/Math.max(last.high-last.low,0.000001);\n const rangeOK=(last.high-last.low)<=a*1.5;\n const score=side==="WAIT"?0:Math.min(100,60+Math.round(bodyRatio*20)+Math.round(closePosition*10)+(rangeOK?10:0));
 if(!fresh||!marketOpen)return {side:"WAIT",reason:"Quote stale or market closed. No scalp setup.",score:0};
 if(side==="WAIT")return {side,reason:"No M1 EMA pullback candle aligned with M5 trend. Avoid chasing price.",score:0};
 const entry=side==="BUY"?last.high:last.low;
 const sl=side==="BUY"?swingLow-(a*0.15):swingHigh+(a*0.15);
 const risk=Math.abs(entry-sl);
 if(!Number.isFinite(risk)||risk<=0||!a||risk>a*(Number($("maxCandleRange").value)||2.5))return {side:"WAIT",reason:"Stop distance invalid or too wide for this M1 setup.",score:0};
 return {side,reason:"M1 pullback + rejection candle aligned with M5 trend. Trigger only after price breaks the signal candle; paper calculation, not a live instruction.",score,entry,sl,tp1:side==="BUY"?entry+risk:entry-risk,tp2:side==="BUY"?entry+risk*1.5:entry-risk*1.5};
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
  const [q,data,m1Result,m5Result,h1Result]=await Promise.all([
   getJson(`${API}/XAUUSD?allowStale=true`),
   getJson(`${API}/XAUUSD/ohlc?interval=15m&limit=200`),
   getJson(`${API}/XAUUSD/ohlc?interval=1m&limit=100`).then(x=>({ok:true,data:x})).catch(e=>({ok:false,error:e.message})),
   getJson(`${API}/XAUUSD/ohlc?interval=5m&limit=100`).then(x=>({ok:true,data:x})).catch(e=>({ok:false,error:e.message})),
   getJson(`${API}/XAUUSD/ohlc?interval=1h&limit=100`).then(x=>({ok:true,data:x})).catch(e=>({ok:false,error:e.message}))
  ]);
  const bars=normalizeBars(data);\n  if(bars.filter(b=>!b.isOpen).length<60)throw Error("Insufficient closed M15 history. Scalping notifications are suppressed.");\n  if(!Number.isFinite(+q.bid)||!Number.isFinite(+q.ask)||+q.ask<+q.bid)throw Error("Provider returned an invalid BID/ASK quote.");
  const m1Bars=m1Result.ok?normalizeBars(m1Result.data):[];
  const m1=m1Result.ok?timeframeBias(m1Bars):{bias:"UNAVAILABLE"};
  const m5=m5Result.ok?timeframeBias(normalizeBars(m5Result.data)):{bias:"UNAVAILABLE"};
  $("tf1").textContent=m1.bias;
  const m15=timeframeBias(bars);
  const h1=h1Result.ok?timeframeBias(normalizeBars(h1Result.data)):{bias:"UNAVAILABLE"};
  $("tf5").textContent=m5.bias;$("tf15").textContent=m15.bias;$("tf60").textContent=h1.bias;
  const aligned=(m5.bias===m15.bias&&m15.bias===h1.bias&&(m15.bias==="BULLISH"||m15.bias==="BEARISH"));
  $("tfAlign").textContent=aligned?"ALIGNED":"NOT ALIGNED";
  $("tfNote").textContent=aligned?"All three timeframe EMA trends agree. This is informational only; CXM price validation is still required.":"Timeframes disagree or one feed is unavailable. No actionable signal is enabled.";
  const stamp=Date.parse(q.timestamp||q.lastQuoteAt||"");const age=Number.isFinite(stamp)?Math.max(0,Math.floor((Date.now()-stamp)/1000)):Infinity;
  const bid=+q.bid,ask=+q.ask,mid=Number.isFinite(+q.mid)?+q.mid:(bid+ask)/2;
  $("price").textContent=fmt(mid);$("bid").textContent=fmt(bid);$("ask").textContent=fmt(ask);$("spread").textContent=fmt(q.spread);$("age").textContent=Number.isFinite(age)?age+"s":"Unknown";
  $("source").textContent=`Source: ${q.source||"Unknown"} · ${q.timestamp||"No timestamp"} · M1: ${m1.bias}`;
  latestProviderQuote={bid,ask,spread:Number.isFinite(+q.spread)?+q.spread:(ask-bid),time:Date.now(),timestamp:q.timestamp||null};
  const marketOpen=String(q.marketState||"").toLowerCase()==="open";
  const fresh=age<=(Number($("maxQuoteAge").value)||30)&&!q.stale&&Number.isFinite(mid);
  const scalp=scalpAnalysis(m1Bars,m5.bias,mid,fresh,marketOpen);
  const spreadValue=Number.isFinite(+q.spread)?+q.spread:(ask-bid);
  const spreadOK=Number.isFinite(spreadValue)&&spreadValue<=Number($("maxSpread").value||0.5);
  const sessionOK=sessionAllowed(),newsOK=!newsPaused(),daily=dailyStats();
  const dailyOK=daily.count<daily.max&&daily.lossPct<daily.limit;
  $("spreadGate").textContent=spreadOK?"PASS":"BLOCK";
  $("sessionGate").textContent=sessionOK?"PASS":"OUTSIDE SESSION";
  $("newsGate").textContent=newsOK?"MANUAL ONLY":"PAUSED";
  $("dailyGate").textContent=dailyOK?"PASS":"LIMIT REACHED";
  const scalpAllowed=spreadOK&&sessionOK&&newsOK&&dailyOK;
  if(!scalpAllowed){scalp.side="WAIT";scalp.entry=null;scalp.sl=null;scalp.tp1=null;scalp.tp2=null;scalp.reason="Setup blocked by spread/session/news/daily risk guard.";}
  if(scalp.score<(Number($("minScalpScore").value)||80)){scalp.side="WAIT";scalp.entry=null;scalp.sl=null;scalp.tp1=null;scalp.tp2=null;scalp.reason="Setup score is below your minimum threshold.";}
  notifyScalp(scalp);
  if(scalp.side!=="WAIT"&&scalp.entry){
   const m1last=m1Bars.filter(b=>!b.isOpen).at(-1);
   if(m1last)recordCandidate({id:(m1last.openTime||"")+ "_M1_"+scalp.side,time:new Date().toISOString(),side:scalp.side,score:scalp.score,bias:"M1/M5 SCALP",price:mid,entry:scalp.entry,sl:scalp.sl,tp1:scalp.tp1,tp2:scalp.tp2,status:"PAPER_WATCH"});
  }
  $("scalpSignal").textContent=scalp.side==="WAIT"?"WAIT":scalp.side+" WATCH";
  $("scalpSignal").style.color=scalp.side==="BUY"?"#66e5a8":scalp.side==="SELL"?"#ff9b91":"#f5c66b";
  $("scalpReason").textContent=scalp.reason;
  $("scalpScore").textContent=scalp.score?scalp.score+"/100":"—";
  $("scalpTrend").textContent="M1 "+m1.bias+" / M5 "+m5.bias;
  $("scalpEntry").textContent=scalp.entry?fmt(scalp.entry):"—";
  $("scalpSL").textContent=scalp.sl?fmt(scalp.sl):"—";
  $("scalpTP1").textContent=scalp.tp1?fmt(scalp.tp1):"—";
  $("scalpTP2").textContent=scalp.tp2?fmt(scalp.tp2):"—";
  $("marketState").textContent=marketOpen&&fresh?"LIVE PROVIDER QUOTE · NOT CXM":!marketOpen?"MARKET CLOSED · LAST KNOWN PROVIDER PRICE":"STALE PROVIDER DATA · WAIT";
  $("dot").style.background=marketOpen&&fresh?"#55d995":"#e2b85f";
  $("feedMeta").textContent=marketOpen&&fresh?"Fresh third-party provider quote received. Not a CXM broker quote; calibration required.":"No actionable signal from stale or closed-market data.";
  $("barCount").textContent=bars.length;
  $("candleStatus").textContent=`${bars.length} M15 bars received · sorted oldest to newest`;
  const closed=bars.filter(b=>!b.isOpen);const closes=closed.map(b=>b.close);
  if(closed.length<60)throw Error(`Need at least 60 closed M15 candles; received ${closed.length}.`);
  const e9=ema(closes,9),e21=ema(closes,21),e50=ema(closes,50),rv=rsi(closes,14),av=atr(closed,14),mh=macdHist(closes);
  $("rsi").textContent=fmt(rv,1);$("ema").textContent=`${fmt(e9)} / ${fmt(e21)}`;$("macd").textContent=fmt(mh,4);$("atr").textContent=fmt(av,3);
  const bullish=e9>e21&&e21>e50,bearish=e9<e21&&e21<e50;
  const macdUp=mh>0,macdDown=mh<0,rsiBull=rv>=50&&rv<=68,rsiBear=rv<=50&&rv>=32;
  const last=closed[closed.length-1],prev=closed[closed.length-2];
  const ms=marketStructure(closed);
  $("structure").textContent=ms.structure;
  $("swingHigh").textContent=fmt(ms.high);
  $("swingLow").textContent=fmt(ms.low);
  $("resistance").textContent=fmt(ms.resistance);
  $("support").textContent=fmt(ms.support);
  $("breakRetest").textContent=ms.event;
  $("structureNote").textContent=ms.event==="NONE"?"No confirmed close-through of the latest confirmed swing level.":"A close-through was detected; a retest is NOT yet confirmed.";
  const bullCandle=last.close>last.open&&last.close>prev.high;
  const bearCandle=last.close<last.open&&last.close<prev.low;
  const bias=bullish?"BULLISH":bearish?"BEARISH":"MIXED";$("bias").textContent=bias;
  const buyScore=(bullish?30:0)+(macdUp?20:0)+(rsiBull?20:0)+(bullCandle?30:0);
  const sellScore=(bearish?30:0)+(macdDown?20:0)+(rsiBear?20:0)+(bearCandle?30:0);
  const side=buyScore>=sellScore?"BUY":"SELL",score=Math.max(buyScore,sellScore);
  if(score>=80&&marketOpen&&fresh&&aligned&&spreadOK&&sessionOK&&newsOK&&dailyOK){
   recordCandidate({id:(last.openTime||"")+"_M15_"+side,time:new Date().toISOString(),candleTime:last.openTime||null,side,score,bias,price:mid,source:q.source||"unknown",status:"WATCH_ONLY"});
  }
  const emaPass=bullish||bearish;
  const rsiPass=bullish?rsiBull:bearish?rsiBear:false;
  const macdPass=bullish?macdUp:bearish?macdDown:false;
  const candlePass=bullish?bullCandle:bearish?bearCandle:false;
  checklist([
   ["EMA 9 / 21 / 50 directional alignment",emaPass,bias],
   ["RSI 14 supports M15 direction",rsiPass,"RSI "+fmt(rv,1)+" · bullish 50–68 / bearish 32–50"],
   ["MACD supports M15 direction",macdPass,"Histogram "+fmt(mh,4)+" · direction "+bias],
   ["Closed candle confirms M15 direction",candlePass,last.close>last.open?"Last closed candle bullish":"Last closed candle bearish"],
   ["M5 / M15 / H1 trend alignment",aligned,"M5 "+m5.bias+" · M15 "+m15.bias+" · H1 "+h1.bias],
   ["Sufficient history",closed.length>=60,closed.length+" closed M15 candles"],
   ["Fresh open-market quote",marketOpen&&fresh,"Quote age "+(Number.isFinite(age)?age+"s":"unknown")]
  ]);  $("confidence").textContent=`${score} / 100`;
  $("signal").textContent="WAIT";$("signal").style.color="#f5c66b";
  $("reason").textContent=score>=80?`${side} setup candidate detected (${score}/100), but not an actionable broker signal.`:`No high-score setup. Current directional bias: ${bias}.`;
  $("entry").textContent=$("sl").textContent=$("tp1").textContent=$("tp2").textContent=$("tp3").textContent="LOCKED";
  $("lockReason").textContent="Actionable entry / SL / TP remain locked: Biquote upstream ScoreCM pricing has not been calibrated against CXM XAUUSDc.";
 }catch(e){
  $("signal").textContent="WAIT";$("reason").textContent=e.message;$("confidence").textContent="— / 100";
  $("lockReason").textContent="No actionable levels are available. Fix the data/history issue and validate the feed first.";
  latestProviderQuote=null;
  ["price","bid","ask","spread","age","scalpEntry","scalpSL","scalpTP1","scalpTP2"].forEach(id=>{if($(id))$(id).textContent="—";});
  ["scalpSignal","signal"].forEach(id=>{if($(id))$(id).textContent="WAIT";});
  $("scalpReason").textContent="Feed/history error. Previous setup invalidated; wait for a successful refresh.";
  $("scalpScore").textContent="—";$("scalpTrend").textContent="UNAVAILABLE";
  $("marketState").textContent="FEED ERROR · WAIT";$("dot").style.background="#e2b85f";
  $("feedMeta").textContent="Provider data unavailable. No cached quote or old setup may be treated as current.";
  ["spreadGate","sessionGate","newsGate","dailyGate"].forEach(id=>$(id).textContent="LOCKED");
  checklist([["Market data / indicators",false,e.message]]);
 }
}
$("balance").addEventListener("input",updateRisk);$("riskPct").addEventListener("input",updateRisk);updateRisk();
$("signalHistory").addEventListener("click",e=>{const b=e.target.closest("button[data-history]");if(b)setOutcome(b.dataset.history,b.dataset.outcome);});
$("clearHistory").addEventListener("click",()=>{if(confirm("Clear all locally stored signal history?")){localStorage.removeItem(HISTORY_KEY);renderHistory();}});
loadTerminalSettings();renderHistory();wireScalpControls();wireCalibration();wireTerminalSettings();
$("refresh").addEventListener("click",refresh);refresh();scheduleRefresh();
if("serviceWorker" in navigator && location.protocol==="https:"){
 window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(err=>console.warn("Offline support unavailable",err)));
}
