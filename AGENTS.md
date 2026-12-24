# Architecture decisions
- Geographic maps use Google Maps JavaScript with the managed browser loader; address searches run in authenticated Lovable Cloud functions through the Google Maps connector so server credentials never reach the browser.
- Keep the OSRM road-route response contract when rendering routes on Google Maps so existing road distances and route summaries remain consistent. Retain the Leaflet map as an offline/error fallback to preserve the existing offline workflow.
