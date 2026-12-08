# Data sources and terms

| Data | Source | Terms | Used |
| --- | --- | --- | --- |
| Freeze probabilities | NOAA NCEI U.S. Climate Normals 1991 to 2020 | U.S. government work, public domain | Bundled |
| Hardiness zones | 2023 USDA Plant Hardiness Zone Map (USDA ARS and PRISM Climate Group, Oregon State University) | Free use with credit | Bundled |
| Soil station list and soil temperature | USDA NRCS Soil Climate Analysis Network (AWDB REST service) | U.S. government work, public domain | List bundled, readings fetched |
| Forecast and observations | National Weather Service API, api.weather.gov | U.S. government work. Requires a User Agent and caching | Fetched |
| ZIP locations | `zipcodes` npm package | BSD license | Bundled |

Fetch rules: the forecast is refreshed when the app is opened and it is older than three hours, and by a background task about every six hours. No screen polls on its own. No paid weather service is used.

No state mesonet is used. Any mesonet added later must have its terms recorded here first.

Crop figures and hydroponic targets are typical published home growing guidance. They are starting points, not guarantees.
