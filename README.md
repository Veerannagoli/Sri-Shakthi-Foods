# Sri Shakthi Foods — Static Website

A responsive, multi-section static storefront with a 112-product editable catalogue, category filters, search, product quick view, cart, customer details form and WhatsApp order hand-off.

## Run locally

1. Install Node.js 18 or newer.
2. In this folder run `npm install`, then `ADMIN_PASSWORD=yourpassword node server.js`
   (Windows PowerShell: `$env:ADMIN_PASSWORD="yourpassword"; node server.js`).
3. Shop: http://localhost:3000  ·  Admin: http://localhost:3000/admin

## Admin panel (products, prices and photos)

Open `/admin` and sign in with `ADMIN_PASSWORD`. The header shows the same trident logo as the shop.

**Products tab**
- **＋ Add product** — pick a category, type the name (Telugu name, description, prices and photo are optional) and press *Add product*. It appears on the shop immediately, with the next SF number.
- Products you add are marked **Added by you** and have **Edit details** and **Delete**. (The original 112 products cannot be deleted; you can still change their prices and photos.)
- Change the 250 g / 500 g (or ml) price of any product, then press **Save changes** (or Ctrl+S). Leave a box empty to show "Price on WhatsApp".
- **Set prices for a category** fills a whole category at once; you can still edit single items before saving.
- **Change photo** uploads a JPG, PNG or WebP (big phone photos are resized automatically). **Use original photo** goes back to the earlier image.
- Search, category and "Needs price / Needs photo / Unsaved" filters help you find what is left to do.

**Category photos tab** — change the round pictures in the shop's category strip. Photos are cropped to a square automatically. Categories that still have a generated "DUMMY IMAGE" (Non-Veg Pickles, Herbal Powders, Vadiyalu) are flagged *Needs a real photo*.

Changes appear on the shop immediately for every visitor. Sign-in lasts 12 hours; repeated wrong passwords are blocked for 15 minutes.

Saved data lives in `data/catalog.json` and `data/uploads/` (or in `DATA_DIR`). **Back this folder up** — it holds your added products, prices and photos. See `DEPLOY-RENDER.txt` for keeping it on Render.

## Folder layout

`server.js` (server + admin API) · `public/` (the website and `public/admin/`) · `data/` (created automatically, not in git)

## Catalogue editing

`public/js/products.js` contains `productSeed` (112 items, built from the owner's notebook list). Each row is `[category, name, (unused), price, Telugu name]`. The catalogue is rendered automatically. Categories: Veg Pickles, Non-Veg Pickles, Spice Powders, Podis, Herbal Powders, Vadiyalu, Oils, Snacks.

## WhatsApp checkout

Cart and customer details stay in the visitor's browser. On submit, the website creates an order summary and opens WhatsApp using the configured business number. The visitor must press Send in WhatsApp. This static site does not store orders or process online payments.

## Prices

Prices start blank and show "Price on WhatsApp". Set them in the admin panel. Once every item in a cart has a price, the cart and the WhatsApp order message include the amounts and a subtotal; otherwise prices are confirmed on WhatsApp.

## Dummy images

Items without a real photo use a generated dummy image (marked "DUMMY IMAGE"). To replace one, drop your photo into `public/assets/products/` with the **same file name** (see `IMAGE-NAMES.csv`). Photos of old catalogue items that are no longer listed are in `public/assets/unused/`.

## Permanent storage

On Render's free plan the disk is erased on restart. Set `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` and the server stores the catalogue and uploaded photos in Supabase Storage instead (bucket `shop-data`, created automatically). Without them it uses `./data` (or `DATA_DIR`) and the admin panel shows a warning. Full steps: `DEPLOY-RENDER.txt`.
