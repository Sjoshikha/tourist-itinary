# Trip.com — nearby places prototype

A responsive, browser-run prototype for tourist and place-owner flows. No build tools or package installation are needed: open `index.html` or serve this folder from a local web server.

## What works in the demo

- Choose a tourist or place-owner account, log in, or sign up with profile and business details.
- Email verification is represented by a **demo-only code (`246810`)**. No email is sent.
- Tourists can search by city/address or select **Use my location** to find nearby places, then browse details and filter by place type, group, party size, and ticket price.
- Favorites, visit history, reviews, and Google Maps directions.
- Place owners can manage hours, open/closed status, location, ticket price, and visitor counts.
- Account and activity data persist in browser `localStorage` on that device. Owner listings appear in tourist discovery; a visit is counted after the tourist confirms they reached the place.

## Nearby places and maps

Nearby discovery uses the public [Photon](https://photon.komoot.io/) geocoding/search service and [OpenStreetMap](https://www.openstreetmap.org/) data. No Google Maps API key is needed. Browser geolocation requires the tourist's permission and usually a secure context (`localhost` or HTTPS). If location access is unavailable, enter a city, address, or latitude/longitude.

Google Maps is only opened for directions after a tourist chooses **Visit now**. OpenStreetMap listings do not reliably include ratings, ticket prices, opening hours, or visitor levels; unavailable details are labeled as such and should be confirmed with the venue. Sample recommendations are illustrative, not verified nearby listings.

## Before production

This is a front-end prototype, not a production service. Replace local storage and the demo verification code with a backend database, secure password hashing and sessions, and a real email-verification provider. Review the Photon and OpenStreetMap services' usage policies, and applicable privacy and location-data requirements before collecting real user information.
