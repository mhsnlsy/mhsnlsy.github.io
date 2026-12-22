# Curiosity Map

An interactive, static prototype added under `/curiosity-map/` on the personal portfolio site.

## Current prototype
- World map based on Natural Earth 1:110m boundaries, distributed as TopoJSON by `world-atlas`.
- 15 pilot countries and 210 directed country-to-country routes.
- Country selection, outbound/inbound profile, category filters, search, pan and zoom.
- Responsive dark UI.

## Data warning
All numeric route strengths and rankings are deterministic synthetic preview values generated in browser code. They are **not Google Trends measurements**. The UI labels this as DEMO DATA. Do not treat the values as actual search-interest metrics.

## Google Trends integration plan
The Google Trends API alpha application has been submitted by the project owner. When access is granted and the API's final data contract is available, implement a server-side collector (e.g. Cloudflare Worker) and publish aggregated JSON snapshots for the static page to consume. Never put API credentials in browser code or a public repository.

Before comparing values across geographies, preserve source scale, geography, topic identifiers, category, time range, aggregation interval, retrieval time, and coverage metadata. Search interest must not be described as absolute search volume, population, survey results, or direct measurement of personal curiosity.

## Libraries and data
- D3 7.9.0
- topojson-client 3.1.0
- `world-atlas` country geometry from Natural Earth 1:110m
- Planned data source: [Google Trends API alpha](https://developers.google.com/search/apis/trends)

## Deployment
The page is a static `index.html` and can be served from the `curiosity-map/` subdirectory of the existing GitHub Pages source branch.
