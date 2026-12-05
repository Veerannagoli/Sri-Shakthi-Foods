/* PRODUCT CATALOGUE
   Replace each image value with your product photo URL or a local path such as assets/products/mango-pickle.jpg.
   Prices are intentionally blank (shown as "Price on WhatsApp").
*/
const productSeed = [
  ["Veg Pickles","Mango Avakaya","",null,"ఆవకాయ"],
  ["Veg Pickles","Magaya","",null,"మాగాయ"],
  ["Veg Pickles","Tomato Pickle","",null,"టమాటా"],
  ["Veg Pickles","Allam Pickle","",null,"అల్లం"],
  ["Veg Pickles","Gongura Pickle","",null,"గోంగూర"],
  ["Veg Pickles","Usirikaya Pickle","",null,"ఉసిరి"],
  ["Veg Pickles","Kakarakaya Pickle","",null,"కాకరకాయ"],
  ["Veg Pickles","Lemon Pickle","",null,"నిమ్మకాయ"],
  ["Veg Pickles","Pudina Pickle","",null,"పుదీనా"],
  ["Veg Pickles","Kothimeera Pickle","",null,"కొత్తిమీర"],
  ["Veg Pickles","Dabbakaya Pickle","",null,"దబ్బకాయ"],
  ["Veg Pickles","Karivepaku Pickle","",null,"కరివేపాకు"],
  ["Veg Pickles","Chintakaya Pickle","",null,"చింతకాయ"],
  ["Veg Pickles","Chintakaya Pandu Mirchi Pickle","",null,"చింతకాయ - పండుమిర్చి"],
  ["Veg Pickles","Chintakaya Pachi Mirchi Pickle","",null,"చింతకాయ - పచ్చిమిర్చి"],
  ["Veg Pickles","Kanda Pickle","",null,"కంద"],
  ["Veg Pickles","Panasa Pottu Avakaya","",null,"పనసపొట్టు - ఆవకాయ"],
  ["Veg Pickles","Cabbage Pickle","",null,"క్యాబేజి"],
  ["Veg Pickles","Mixed Vegetable Pickle","",null,"మిక్స్డ్ వెజ్"],
  ["Veg Pickles","Mamidi Allam Pickle","",null,"మామిడి అల్లం"],
  ["Non-Veg Pickles","Chicken Pickle","",null,"చికెన్"],
  ["Non-Veg Pickles","Chicken Gongura Pickle","",null,"చికెన్ - గోంగూర"],
  ["Non-Veg Pickles","Chicken Tamarind Pickle","",null,"చికెన్ - చింతపండు"],
  ["Non-Veg Pickles","Prawn Pickle","",null,"రొయ్యలు"],
  ["Non-Veg Pickles","Prawn Gongura Pickle","",null,"రొయ్యలు - గోంగూర"],
  ["Non-Veg Pickles","Mutton Pickle","",null,"మటన్"],
  ["Non-Veg Pickles","Mutton Gongura Pickle","",null,"మటన్ - గోంగూర"],
  ["Non-Veg Pickles","Fish Korameenu Pickle","",null,"కొరమీను"],
  ["Non-Veg Pickles","Fish Ravva Pickle","",null,"రవ్వ చేప"],
  ["Non-Veg Pickles","Crab Pickle","",null,"పీత"],
  ["Spice Powders","Kashmiri Karam","",null,"కాశ్మీరీ కారం"],
  ["Spice Powders","Pachadi Karam","",null,"పచ్చడి కారం"],
  ["Spice Powders","Masala Karam","",null,"మసాలా కారం"],
  ["Spice Powders","Garam Masala","",null,"గరం మసాలా"],
  ["Spice Powders","Turmeric Powder","",null,"పసుపు పొడి"],
  ["Spice Powders","Coriander Powder","",null,"ధనియాల పొడి"],
  ["Spice Powders","Cumin Powder","",null,"జీలకర్ర పొడి"],
  ["Spice Powders","Mustard Powder","",null,"ఆవ పిండి"],
  ["Spice Powders","Menthi Powder","",null,"మెంతి పిండి"],
  ["Podis","Munagaku Karam","",null,"మునగాకు కారం"],
  ["Podis","Curry Leaf Karam","",null,"కరివేపాకు కారం"],
  ["Podis","Gongura Karam Podi","",null,"గోంగూర కారం"],
  ["Podis","Avisaginjala Karam","",null,"అవిసెగింజల కారం"],
  ["Podis","Jeedipappu Karam","",null,"జీడిపప్పు కారం"],
  ["Podis","Nuvvula Karam","",null,"నువ్వుల కారం"],
  ["Podis","Kobbari Karam","",null,"కొబ్బరి కారం"],
  ["Podis","Kakarakaya Karam","",null,"కాకరకాయ కారం"],
  ["Podis","Ulli Karam","",null,"ఉల్లి కారం"],
  ["Podis","Kandi Podi","",null,"కంది పొడి"],
  ["Podis","Putnala Podi","",null,"పుట్నాల పొడి"],
  ["Podis","Vellulli Karam","",null,"వెల్లుల్లి కారం"],
  ["Podis","Nalla Karam","",null,"నల్ల కారం"],
  ["Vadiyalu","Biyyam Pindi Vadiyalu","",null,"బియ్యం పిండి వడియాలు"],
  ["Vadiyalu","Sabbu Biyyam Vadiyalu","",null,"సగ్గు బియ్యం వడియాలు"],
  ["Vadiyalu","Bombay Rava Vadiyalu","",null,"బొంబాయి రవ్వ వడియాలు"],
  ["Vadiyalu","Usiri Vadiyalu","",null,"ఉసిరి వడియాలు"],
  ["Vadiyalu","Pesara Pappu Vadiyalu","",null,"పెసర పప్పు వడియాలు"],
  ["Vadiyalu","Minapappu Vadiyalu","",null,"మినపప్పు వడియాలు"],
  ["Vadiyalu","Minapa Pottu Vadiyalu","",null,"మినప పొట్టు వడియాలు"],
  ["Vadiyalu","Gummadi Vadiyalu","",null,"గుమ్మడి వడియాలు"],
  ["Vadiyalu","Challa Mirapakayalu","",null,"చల్ల మిరపకాయలు"],
  ["Herbal Powders","Usiri Powder","",null,"ఉసిరి"],
  ["Herbal Powders","Munaga Powder","",null,"మునగ"],
  ["Herbal Powders","Karivepaku Powder","",null,"కరివేపాకు"],
  ["Herbal Powders","Mandara Powder","",null,"మందార"],
  ["Herbal Powders","Guntagalagaraku Powder","",null,"గుంటగలగరాకు"],
  ["Herbal Powders","Nalleru Kadalu Powder","",null,"నల్లేరు కాడలు"],
  ["Herbal Powders","Panasa Powder","",null,"పనస పౌడర్"],
  ["Herbal Powders","Dry Dates Powder","",null,"డ్రై డేట్స్ పౌడర్"],
  ["Herbal Powders","Beetroot Powder","",null,"బీట్ రూట్"],
  ["Herbal Powders","Carrot Powder","",null,"క్యారెట్"],
  ["Herbal Powders","Apple Beetroot Carrot Powder","",null,"ఆపిల్ - బీట్రూట్ - క్యారెట్"],
  ["Herbal Powders","Gorintaku Powder","",null,"గోరింటాకు"],
  ["Herbal Powders","Tippateega Powder","",null,"తిప్పతీగ"],
  ["Oils","Cold-Pressed Groundnut Oil","",null,""],
  ["Oils","Cold-Pressed Sesame Oil","",null,""],
  ["Oils","Cold-Pressed Coconut Oil","",null,""],
  ["Oils","Cold-Pressed Sunflower Oil","",null,""],
  ["Oils","Groundnut Oil – 1 L","",null,""],
  ["Oils","Sesame Oil – 1 L","",null,""],
  ["Oils","Coconut Oil – 500 ml","",null,""],
  ["Oils","Castor Oil","",null,""],
  ["Oils","Flaxseed Oil","",null,""],
  ["Oils","Mustard Oil","",null,""],
  ["Snacks","Rice Fryums","",null,""],
  ["Snacks","Sago Fryums","",null,""],
  ["Snacks","Wheat Fryums","",null,""],
  ["Snacks","Ring Fryums","",null,""],
  ["Snacks","Wheel Fryums","",null,""],
  ["Snacks","Chilli Fryums","",null,""],
  ["Snacks","Vadam","",null,""],
  ["Snacks","Appalam","",null,""],
  ["Snacks","Potato Chips","",null,""],
  ["Snacks","Banana Chips","",null,""],
  ["Snacks","Masala Peanuts","",null,""],
  ["Snacks","Chekkalu","",null,""],
  ["Snacks","Murukulu","",null,""],
  ["Snacks","Janthikalu","",null,""],
  ["Snacks","Ribbon Pakoda","",null,""],
  ["Snacks","Boondi Mixture","",null,""],
  ["Snacks","Karam Pusa","",null,""],
  ["Snacks","Atukula Mixture","",null,""],
  ["Snacks","Corn Flakes Mixture","",null,""],
  ["Snacks","Peanut Chikki","",null,""],
  ["Oils","Almond Oil","",null,""],
  ["Oils","Neem Oil","",null,""],
  ["Snacks","Nuvvula Undalu","",null,""],
  ["Snacks","Ravva Laddu","",null,""],
  ["Snacks","Boondi Laddu","",null,""],
  ["Snacks","Kajjikayalu","",null,""],
  ["Snacks","Sunnundalu","",null,""],
  ["Snacks","Bellam Gavvalu","",null,""]
];
const productDescriptions = {
  "Veg Pickles":"A traditional Andhra-style favourite, prepared with a thoughtful blend of spices. A delicious companion to everyday meals.",
  "Non-Veg Pickles":"Rich, spicy Andhra-style non-veg pickle, slow-cooked with traditional spices. Best enjoyed with hot rice and ghee.",
  "Spice Powders":"A fragrant kitchen essential made for flavourful everyday cooking. Add a spoonful to bring your recipes to life.",
  "Podis":"A much-loved South Indian table favourite. Enjoy with hot rice, ghee, idli or dosa.",
  "Herbal Powders":"A pure, simple herbal powder made from carefully dried ingredients. Ask us how best to use it.",
  "Vadiyalu":"Sun-dried and ready to fry, traditional vadiyalu make a crunchy side for any meal. Keep sealed to retain crispness.",
  "Oils":"A versatile kitchen essential for your everyday cooking. Store in a cool, dry place away from direct sunlight.",
  "Snacks":"A delicious teatime companion, perfect for sharing with family and friends. Keep sealed to retain freshness."
};
const productColors = {"Veg Pickles":"#8b3c2c","Non-Veg Pickles":"#6e2a22","Herbal Powders":"#4f6b3a","Vadiyalu":"#a07a3c","Spice Powders":"#b86a2e","Podis":"#66734a","Oils":"#9a7838","Snacks":"#9a6548"};
const productImageByCategory = {
  "Non-Veg Pickles": "https://images.pexels.com/photos/35267279/pexels-photo-35267279.jpeg?auto=compress&cs=tinysrgb&w=900",
  "Herbal Powders": "https://images.pexels.com/photos/6808976/pexels-photo-6808976.jpeg?auto=compress&cs=tinysrgb&w=900",
  "Vadiyalu": "https://images.pexels.com/photos/11196935/pexels-photo-11196935.jpeg?auto=compress&cs=tinysrgb&w=900",
  "Veg Pickles": "https://images.pexels.com/photos/35267279/pexels-photo-35267279.jpeg?auto=compress&cs=tinysrgb&w=900",
  "Spice Powders": "https://images.pexels.com/photos/6808976/pexels-photo-6808976.jpeg?auto=compress&cs=tinysrgb&w=900",
  "Podis": "https://images.pexels.com/photos/32830296/pexels-photo-32830296.jpeg?auto=compress&cs=tinysrgb&w=900",
  "Oils": "https://images.pexels.com/photos/32144893/pexels-photo-32144893.jpeg?auto=compress&cs=tinysrgb&w=900",
  "Snacks": "https://images.pexels.com/photos/11196935/pexels-photo-11196935.jpeg?auto=compress&cs=tinysrgb&w=900"
};
const slugify = n => n.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const sizeSets = {"Veg Pickles":[["250 g",1],["500 g",1.9]],"Non-Veg Pickles":[["250 g",1],["500 g",1.9]],"Herbal Powders":[["250 g",1],["500 g",1.9]],"Vadiyalu":[["250 g",1],["500 g",1.9]],"Spice Powders":[["250 g",1],["500 g",1.9]],"Podis":[["250 g",1],["500 g",1.9]],"Oils":[["250 ml",1],["500 ml",1.9]],"Snacks":[["250 g",1],["500 g",1.9]]};
const priceFor = () => null; // prices removed — add real prices later (see README)
// Products that have a real photo in assets/products/ (these are shown first and used in the moving strip).
// When you add a new real photo, add its file name (without .jpg) here.
const realPhotoSlugs = ["allam-pickle","almond-oil","appalam","atukula-mixture","banana-chips","bellam-gavvalu","boondi-laddu","boondi-mixture","cabbage-pickle","castor-oil","chekkalu","chilli-fryums","chintakaya-pickle","coconut-oil-500-ml","cold-pressed-coconut-oil","cold-pressed-groundnut-oil","cold-pressed-sesame-oil","cold-pressed-sunflower-oil","coriander-powder","cumin-powder","curry-leaf-karam","flaxseed-oil","groundnut-oil-1-l","karam-pusa","mustard-oil","neem-oil","sesame-oil-1-l","sunnundalu"];
const products = productSeed.map((p,i)=>({id:i+1,category:p[0],name:p[1],te:p[4]||"",description:productDescriptions[p[0]],price:p[3],size:sizeSets[p[0]][0][0],sizes:sizeSets[p[0]].map(([label,m])=>({label,price:priceFor(p[3],m)})),slug:slugify(p[1]),image:`assets/products/${slugify(p[1])}.jpg`,fallback:productImageByCategory[p[0]],color:productColors[p[0]],tag:"",featured:false,hasPhoto:realPhotoSlugs.includes(slugify(p[1]))}));
products.filter(x=>x.hasPhoto).slice(0,8).forEach(x=>{x.tag="CUSTOMER FAVOURITE";x.featured=true;});
// Ticker: 15 products with real photos, picked evenly across the list
const tickerProducts = (()=>{const r=products.filter(x=>x.hasPhoto);const n=Math.min(15,r.length);return Array.from({length:n},(_,k)=>r[Math.floor(k*r.length/n)]);})();

// ---- Shared helpers (used by the shop and by the admin panel) ----
const CATEGORIES = [...new Set(productSeed.map(p=>p[0]))];
const categoryLabels = {"Podis":"Podulu (Podis)","Oils":"Cold-Pressed Oils","Snacks":"Snacks & Fryums"};
const categoryKey = c => c==='All' ? 'all' : slugify(c);            // e.g. "Veg Pickles" -> "veg-pickles"
const categoryDefaultImage = c => `assets/categories/${categoryKey(c)}.jpg`;
// Category photos that are still generated "DUMMY IMAGE" placeholders (replace them from Admin > Category photos)
const placeholderCategoryKeys = ["non-veg-pickles","herbal-powders","vadiyalu"];
// Products added from the admin panel arrive from the server as plain records; this turns one into a full product.
const buildCustomProduct = r => { const c=r.category, sz=sizeSets[c]||sizeSets["Veg Pickles"];
  return {id:r.id,category:c,name:r.name,te:r.te||"",description:r.description||productDescriptions[c],price:null,size:sz[0][0],sizes:sz.map(([label])=>({label,price:null})),slug:r.slug,image:categoryDefaultImage(c),fallback:categoryDefaultImage(c),color:productColors[c],tag:"",featured:false,hasPhoto:false,custom:true}; };
