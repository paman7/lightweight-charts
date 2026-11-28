# Lightweight Charts + Drawing Tools

A TradingView-style drawing workspace built with Lightweight Charts v5 and
`lightweight-charts-drawing` (86 drawing tools).

## Included
- All 86 drawing tools from the drawing-tools package, arranged in tool groups and sections
- Trend lines, channels, pitchforks, Fibonacci/Gann, chart patterns, Elliott waves, cycles
- Long/short positions, measurement tools, volume-based tools, shapes, arrows, text and notes
- Drawing selection, multi-select, magnet, hide/show, clear, JSON import/export
- Browser-local persistence
- Mobile touch hit tolerance

## Run locally
```bash
npm install
npm run dev
```

The current candles are **synthetic demo candles**, not live XAUUSD prices. This lets you test the drawing tools before connecting your own data source. Once you provide your API/MT5 bridge format, connect it to `series.setData()` for historical bars and `series.update()` for live candles.

## Deploy
GitHub Actions builds and deploys the site from the `combined-drawing-tools` branch. In repository Settings → Pages, set the source to **GitHub Actions** if it is not already configured.

## Licensing
See `LICENSE`, `LICENSE.DRAWING`, and `NOTICE` for upstream attribution and license details.
