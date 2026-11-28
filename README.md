# Gold Chart — Live XAU/USD + Drawing Tools

Combined starter: Lightweight Charts v5 and the drawing tools package (86 tools).

## Run
```bash
npm install
npm run dev
```

## Market data
The chart now uses XAUS.com public XAU/USD spot API:
- Spot: `https://xaus.com/api/v1/spot?compact=1&unit=oz`
- Recorded intraday series: `https://xaus.com/api/v1/intraday?symbol=xau&hours=48`

The source publishes live/last-known spot with a `data_state` and timestamp. UI checks freshness and labels LIVE/STALE/OFFLINE. The chart polls every 30 seconds; upstream source sampling may be slower. The intraday history is sampled around every 2 minutes, so displayed 2m candles are aggregated from sampled spot points—not exchange volume or XM broker candles. XAUS spot may differ from your XM bid/ask spread and quote.

Source: https://xaus.com/about/ (attribution appreciated).

## GitHub Pages
The site can be built with `npm run build` and deployed from `dist/`. Keep the provider attribution visible. No API key is embedded in this public frontend.

## Drawing tools
Grouped toolbar, selection, magnet, visibility, clear, JSON import/export and browser-local persistence.
