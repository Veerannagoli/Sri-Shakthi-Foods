HOW TO ADD YOUR PHOTOS
======================
1. Products  -> assets/products/
   Every product already has a placeholder file with its exact name (e.g. mango-avakaya.jpg).
   Just REPLACE that file with your real photo, keeping the SAME NAME. Nothing else to change.
   - Best size: 800 x 800 px (square), under 200 KB. .jpg is best (.png / .webp also work).
   - Extra angles (optional): add  mango-avakaya-2.jpg  and  mango-avakaya-3.jpg  -> they appear
     as small pictures inside the product popup and customers can tap to switch.
2. Categories (round pictures) -> assets/categories/
   all.jpg, pickles.jpg, spice-powders.jpg, podis.jpg, oils.jpg, snacks.jpg  (square, 500 x 500 px).
3. Full list of all 100 file names: open IMAGE-NAMES.csv in Excel (same folder as index.html).

4. Unit / store / van photos -> assets/photos/   (replace with your ORIGINAL photos, same file names)
   facility-pickle-room.jpg   facility-oil-counter.jpg   facility-drying-yard.jpg   facility-retail-store.jpg   (4:3, 1200x900)
   gallery-menu-banner.jpg    gallery-pouch-shelves.jpg  gallery-solar-drying.jpg   gallery-walk-in-store.jpg  (any shape)
   wholesale-van.jpg          (wide, 1200x600)
   NOTE: your 9 photos are added (originals were ~680 px wide). Higher-resolution versions (1200 px+) will look sharper.
5. Product photos: the 25 real poster photos are already added. They are landscape (3:2); keep using 3:2 (e.g. 1200x800) for the rest.

6. To add a new product photo: save it as assets/products/<name>.jpg, then add <name> to the realPhotoSlugs list at the top of js/products.js (so it shows first and in the moving strip).
7. When your real prices are in js/products.js, set samplePrices:false in js/config.js to hide the 'sample price' note.
