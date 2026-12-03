# Sri Shakthi Foods — Static Website

A responsive, multi-section static storefront with a 39-product photo-backed editable catalogue, category filters, search, product quick view, cart, customer details form and WhatsApp order hand-off.

## Run locally

1. Extract the ZIP.
2. Open `index.html` in a browser, or run a local static server from this folder:
   - Python: `python -m http.server 8000`
   - Open `http://localhost:8000`

No backend, database, build step or npm installation is required.

## Deploy on Render (Static Site)

1. Push this folder to a GitHub repository.
2. In Render choose **New → Static Site** and connect the repository.
3. Set **Root Directory** to the project folder if it is inside a larger repository.
4. Build Command: leave blank.
5. Publish Directory: `.`
6. Deploy.

## Important: configure before publishing

- Open `js/config.js` and replace `91XXXXXXXXXX` with the business WhatsApp number (country code + 10 digits, numbers only; example format `919876543210`).
- Open `js/products.js` and edit the 39 product entries, sizes, descriptions and illustrative prices with the real catalogue.
- Replace each product's `image: ""` with a local image path or image URL. The current design uses branded colour-block placeholders, so the site works before product photography is ready.
- Update contact/location copy in `index.html` as required.

## Catalogue editing

`js/products.js` contains `productSeed`, with 39 photo-backed products from the supplied product list. Each row is `[category, name, short description, price]`. The catalogue is rendered automatically. Supported categories: Pickles, Spice Powders, Podis, Oils, Snacks.

## WhatsApp checkout

Cart and customer details stay in the visitor's browser. On submit, the website creates an order summary and opens WhatsApp using the configured business number. The visitor must press Send in WhatsApp. This static site does not store orders or process online payments.

## Price note

All current prices are illustrative starter values for layout/testing, not verified Sri Shakthi Foods prices. Replace them before taking live orders.
