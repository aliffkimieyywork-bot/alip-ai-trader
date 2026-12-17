const API="https://biquote.io/api";
const $=id=>document.getElementById(id);
const fmt=n=>Number.isFinite(Number(n))?Number(n).toFixed(3):"—";
function setState(label,color){$("marketState").textContent=label;$("dot").style.background=color;}
async function loadQuote(){
 try{
  const r=await fetch(`${API}/XAUUSD?allowStale=true`,{cache:"no-store"});
  if(!r.ok) throw new Error(`Quote HTTP ${r.status}`);
  const q=await r.json();
  const stamp=Date.parse(q.timestamp||q.lastQuoteAt||"");
  const age=Number.isFinite(stamp)?Math.max(0,Math.floor((Date.now()-stamp)/1000)):Number(q.quoteAgeSeconds);
  $("price").textContent=fmt(q.mid ?? ((Number(q.bid)+Number(q.ask))/2));
  $("bid").textContent=fmt(q.bid);$("ask").textContent=fmt(q.ask);$("spread").textContent=fmt(q.spread);
  $("age").textContent=Number.isFinite(age)?`${age}s`:"Unknown";
  $("source").textContent=`Source: ${q.source||"Not specified"} · ${q.timestamp||"No timestamp"}`;
  const open=String(q.marketState||"").toLowerCase()==="open";
  const fresh=Number.isFinite(age)&&age<=60&&!q.stale;
  if(open&&fresh){setState("LIVE QUOTE · DATA FRESH","#55d995");$("feedMeta").textContent="Fresh quote received. Signal engine remains disabled pending broker-price validation.";}
  else if(!open){setState("MARKET CLOSED · LAST KNOWN PRICE","#e2b85f");$("feedMeta").textContent="No live trading quote while market is closed.";}
  else {setState("STALE DATA · WAIT","#ed766d");$("feedMeta").textContent="Quote is older than 60 seconds. No signal will be generated.";}
 }catch(e){setState("FEED ERROR · WAIT","#ed766d");$("feedMeta").textContent=e.message;$("price").textContent="—";}
}
async function loadCandles(){
 try{
  const r=await fetch(`${API}/XAUUSD/ohlc?interval=15m&limit=8`,{cache:"no-store"});
  if(!r.ok) throw new Error(`Candle HTTP ${r.status}`);
  const data=await r.json();const bars=data.bars||[];
  $("candles").innerHTML="";
  bars.slice(0,8).forEach(b=>{
   const d=document.createElement("div");d.className="candle";
   const t=new Date(b.openTime).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
   d.innerHTML=`<span>${t}${b.isOpen?" · OPEN":""}</span><b>O ${fmt(b.open)} · H ${fmt(b.high)} · L ${fmt(b.low)} · C ${fmt(b.close)}</b>`;
   $("candles").appendChild(d);
  });
  $("candleStatus").textContent=bars.length?`${bars.length} M15 bars · timestamps in your local time`:"No candle bars returned.";
 }catch(e){$("candleStatus").textContent=`Candle feed error: ${e.message}`;}
}
async function refresh(){await Promise.all([loadQuote(),loadCandles()]);}
$("refresh").addEventListener("click",refresh);
refresh();
setInterval(loadQuote,30000);
setInterval(loadCandles,90000);