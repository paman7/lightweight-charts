import "./style.css";
import { CandlestickSeries, createChart, type Time } from "lightweight-charts";
import { DrawingManager } from "lightweight-charts-drawing";
import { initializeToolbar } from "./toolbar";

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

// Placeholder OHLC candles only so the drawing tools can be tested before the
// user supplies their preferred live XAUUSD feed. Never label these as market data.
type Bar = { time: Time; open: number; high: number; low: number; close: number };
const bars: Bar[] = [];
let close = 2350;
const start = Math.floor(Date.now() / 1000 / 60) * 60 - 180 * 60;
for (let i = 0; i < 180; i++) {
  const drift = Math.sin(i / 11) * 1.25 + Math.cos(i / 7) * 0.65;
  const open = close;
  close = open + drift + (Math.sin(i * 1.7) * 0.45);
  bars.push({ time: (start + i * 60) as Time, open, close, high: Math.max(open, close) + 0.35 + Math.abs(Math.sin(i)) * 0.6, low: Math.min(open, close) - 0.35 - Math.abs(Math.cos(i)) * 0.5 });
}
series.setData(bars);
chart.timeScale().fitContent();

const drawings = new DrawingManager(chart, series, { magnet: "weak", touchHitTolerance: 18, stayInDrawingMode: true });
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

const state = document.getElementById("feed-state");
if (state) { state.textContent = "WAITING FOR FEED"; state.className = "feed-stale"; }
const detail = document.getElementById("feed-updated");
if (detail) detail.textContent = "Demo candles · connect your XAUUSD source next";
const price = document.getElementById("last-price");
if (price) price.textContent = close.toFixed(2);

window.addEventListener("beforeunload", () => { drawings.destroy(); chart.remove(); });
