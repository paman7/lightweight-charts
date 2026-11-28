import "./style.css";
import { CandlestickSeries, createChart, type Time } from "lightweight-charts";
import { DrawingManager } from "lightweight-charts-drawing";
import { initializeToolbar } from "./toolbar";

const API = "https://xaus.com/api/v1";
const chartEl = document.getElementById("chart");
if (!chartEl) throw new Error("Missing #chart element");
const chart = createChart(chartEl, {
  autoSize: true,
  layout: { background: { color: "#0b0e13" }, textColor: "#c8d0dc", fontFamily: "Inter, system-ui, sans-serif" },
  grid: { vertLines: { color: "#171d27" }, horzLines: { color: "#171d27" } },
  rightPriceScale: { borderColor: "#283140" },
  timeScale: { borderColor: "#283140", rightOffset: 10, timeVisible: true },
  crosshair: { vertLine: { color: "#8b95a7", labelBackgroundColor: "#343e50" }, horzLine: { color: "#8b95a7", labelBackgroundColor: "#343e50" } },
});
const series = chart.addSeries(CandlestickSeries, {
  upColor: "#16a085", downColor: "#e04f5f", borderVisible: false,
  wickUpColor: "#16a085", wickDownColor: "#e04f5f",
});
type Bar = { time: Time; open: number; high: number; low: number; close: number };
let bars: Bar[] = [];
const priceNode = document.getElementById("last-price");
const feedNode = document.getElementById("feed-state");
const updatedNode = document.getElementById("feed-updated");
function status(state: string, detail = "") {
  if (feedNode) { feedNode.textContent = state; feedNode.className = state === "LIVE" ? "feed-live" : "feed-stale"; }
  if (updatedNode) updatedNode.textContent = detail;
}
function setPrice(value: number) { if (priceNode) priceNode.textContent = value.toFixed(2); }
function parseState(data: any) {
  const time = data.price_as_of ?? data.data_state?.as_of ?? data.updated_at;
  const age = data.data_state?.age_seconds;
  const parsedAge = typeof age === "number" ? age : time ? (Date.now() - Date.parse(time)) / 1000 : Infinity;
  return { time, age: parsedAge, fresh: data.data_state?.status === "fresh" && parsedAge <= 180 };
}
function buildBars(points: {t:number;p:number}[]): Bar[] {
  const map = new Map<number, number[]>();
  for (const point of points) {
    if (!Number.isFinite(point.t) || !Number.isFinite(point.p)) continue;
    const bucket = Math.floor(point.t / 300) * 300; // XAUS records spot points at approximately 5-minute cadence
    const values = map.get(bucket) ?? []; values.push(point.p); map.set(bucket, values);
  }
  return [...map.entries()].sort((a,b)=>a[0]-b[0]).map(([t,v])=>({
    time:t as Time, open:v[0], high:Math.max(...v), low:Math.min(...v), close:v[v.length-1]
  }));
}
async function loadHistory() {
  // Prefer actual OHLC candles from XAUS chart endpoint; fall back to its recorded spot series.
  const response = await fetch(API + "/chart?symbol=xau&range=1d&interval=1m", { cache: "no-store" });
  if (response.ok) {
    const data = await response.json();
    bars = (data.points ?? []).filter((p:any)=>Number.isFinite(p.t)&&Number.isFinite(p.o)&&Number.isFinite(p.h)&&Number.isFinite(p.l)&&Number.isFinite(p.c))
      .map((p:any)=>({time:p.t as Time,open:p.o,high:p.h,low:p.l,close:p.c}));
  }
  if (!bars.length) {
    const history = await fetch(API + "/intraday?symbol=xau&hours=48", { cache: "no-store" });
    if (!history.ok) throw new Error("Gold intraday history HTTP " + history.status);
    const data = await history.json();
    bars = buildBars(data.points ?? []);
  }
  if (!bars.length) throw new Error("No real XAU spot history returned");
  series.setData(bars);
  chart.timeScale().fitContent();
}
async function refreshSpot() {
  const response = await fetch(API + "/spot?compact=1&unit=oz", { cache: "no-store" });
  if (!response.ok) throw new Error("Gold spot HTTP " + response.status);
  const data = await response.json();
  const value = Number(data.xau?.price ?? data.spot_usd_oz);
  if (!Number.isFinite(value) || value <= 0) throw new Error("Invalid gold spot quote");
  const freshness = parseState(data);
  setPrice(value);
  if (!bars.length) return;
  const epoch = data.updated_at ? Math.floor(Date.parse(data.updated_at)/1000) : Math.floor(Date.now()/1000);
  const bucket = Math.floor(epoch/60)*60 as Time;
  const last = bars[bars.length-1];
  if (Number(last.time) === Number(bucket)) {
    const updated = {...last, high:Math.max(last.high,value), low:Math.min(last.low,value), close:value};
    bars[bars.length-1]=updated; series.update(updated);
  } else if (Number(bucket) > Number(last.time)) {
    const next:Bar={time:bucket,open:last.close,high:Math.max(last.close,value),low:Math.min(last.close,value),close:value};
    bars.push(next); if(bars.length>1600)bars.shift(); series.update(next);
  }
  status(freshness.fresh ? "LIVE" : "STALE", freshness.time ? "Quote observed " + new Date(freshness.time).toLocaleTimeString() : "Source timestamp unavailable");
}
const drawings = new DrawingManager(chart, series, { magnet: "weak", touchHitTolerance: 18 });
const STORE = "gold-chart-drawing-v1";
try { drawings.importJSON(localStorage.getItem(STORE) ?? "[]"); } catch { /* ignore invalid saved drawings */ }
drawings.on("change", () => localStorage.setItem(STORE, drawings.exportJSON()));
initializeToolbar(drawings);

document.getElementById("save")?.addEventListener("click", () => {
  const blob = new Blob([drawings.exportJSON()], { type: "application/json" });
  const url = URL.createObjectURL(blob); const a = document.createElement("a");
  a.href = url; a.download = "gold-drawings.json"; a.click(); URL.revokeObjectURL(url);
});
document.getElementById("load")?.addEventListener("click", () => document.getElementById("import-file")?.click());
document.getElementById("import-file")?.addEventListener("change", async (event) => {
  const file = (event.target as HTMLInputElement).files?.[0]; if (!file) return;
  try { drawings.importJSON(await file.text()); } catch (error) { alert("Invalid drawing file: " + (error as Error).message); }
});
document.getElementById("clear")?.addEventListener("click", () => { if (confirm("Delete all drawings?")) drawings.clear(); });

(async () => {
  status("CONNECTING", "Loading real XAU/USD spot feed");
  try { await loadHistory(); await refreshSpot(); }
  catch (error) { status("OFFLINE", (error as Error).message); }
  // Poll public spot quote. Provider cadence and market state determine actual update frequency.
  window.setInterval(async () => {
    try { await refreshSpot(); }
    catch (error) { status("OFFLINE", (error as Error).message); }
  }, 60000);
})();
window.addEventListener("beforeunload", () => { drawings.destroy(); chart.remove(); });
