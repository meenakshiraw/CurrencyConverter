# Currency Converter Website

Full-stack currency converter built with Node.js, Express, HTML, CSS and browser-native JavaScript.

## Run locally
1. Install Node.js 18.17 or newer.
2. Extract the ZIP archive.
3. Open a terminal in the extracted folder.
4. Run `npm install`.
5. Run `npm start`.
6. Open `http://localhost:3000`.

## Features
- Responsive currency converter and searchable exchange-rate table.
- Currency swapping and popular conversion pairs.
- Backend endpoints for currencies and exchange rates.
- Input validation, error handling and one-hour in-memory caching.
- Homepage SEO title, meta description and one clear H1 heading.
- Six individual currency-pair landing pages with unique titles, descriptions, H1 headings and useful explanatory copy.
- Internal links, canonical URLs, `sitemap.xml` and `robots.txt`.

## Backend endpoints
- `GET /api/currencies`
- `GET /api/rates?base=USD`
- `GET /api/rate?from=USD&to=INR`

The backend retrieves reference exchange-rate data from an external data service. The website does not promise second-by-second updates or guaranteed transaction prices.

## Deployment
This Express app needs a Node.js host that supports a persistent Node process, such as Render, Railway or a VPS. Use `npm start` as the start command and allow the host to provide the `PORT` environment variable. The project is not configured as a Vercel serverless app; adapting the backend routes is required before deploying it to Vercel.

## Before publishing
Replace `currencyconvert.best` in canonical URLs, sitemap and robots file if you choose a different domain. Confirm the domain is yours and configured with your hosting provider. Test all pages on mobile and desktop, and verify the sitemap in Google Search Console.

## Important rate note
Rates are reference information and may differ from prices offered by banks, card issuers or money-transfer services. The update schedule depends on the underlying data provider.

## Automatic conversion
The Convert Now button has been removed. The converted amount recalculates automatically while the user types, and updates when either currency is changed.

## Default amount behaviour
- The converter starts with an amount of `1` on the homepage and every currency-pair landing page.
- Refreshing or reopening a page resets the amount to `1`.
- The converted value recalculates automatically using the selected currency pair.
