# Trip.com — nearby places prototype

A responsive, browser-run prototype for the Trip.com tourist and place-owner flows. No build tools or package installation are needed: open `index.html` in a browser or serve this folder from a local web server.

## What works in the demo

- Choose a tourist or place-owner account, log in, or create an account with profile and business details.
- Email verification is represented by a **demo-only code (`246810`)**. No email is sent.
- Tourist discovery, browser geolocation permission, place details, category/group/party-size/price filters, favorites, visit history, reviews, and Google Maps directions.
- Place-owner opening hours, open/closed state, location, ticket price, and visitor count.
- Account and activity data persist in browser `localStorage` on that device.
- Owner listings created in the demo appear in tourist discovery; a visit is counted after the tourist confirms they reached the place.

## Google Places

The site starts with clearly labeled sample places. Sample entries are not real nearby listings; their Maps buttons open a Google Maps search rather than claiming exact coordinates. To use live Google listings, sign in as an owner, open **My profile → Configure Google Maps**, and provide a Google Maps JavaScript API key with **Maps JavaScript API** and **Places API (New)** enabled. Restrict the key to your site origin and the required APIs. Search a location or use your current location to fetch nearby attractions, ratings, visitor counts, and Google Maps directions. Browser location access generally requires `localhost` or HTTPS.

Google Place results do not provide reliable ticket prices or a complete visitor-density/opening-time feed for every location. Those values are labeled as estimates or venue-check details rather than presented as verified facts.

## Before production

This is a front-end prototype, not a production service. Replace local storage and the demo verification code with a backend database, secure password hashing and sessions, and a real email-verification provider. Keep Google API keys restricted, add server-side authorization and validation, and review applicable privacy and location-data requirements before collecting real user information.
