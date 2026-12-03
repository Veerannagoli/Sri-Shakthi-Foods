/* PRODUCT CATALOGUE
   Replace each image value with your product photo URL or a local path such as assets/products/mango-pickle.jpg.
   Replace sample prices and descriptions with confirmed business information before launch.
*/
const productSeed = [
  ["Snacks", "Karam Pusa", "A crisp, spicy Andhra-style savoury snack.", 119],
  ["Snacks", "Sunnundalu", "A traditional Andhra sweet made for festive sharing.", 179],
  ["Podis", "Dosa Podi", "A flavourful podi to enjoy with dosa and idli.", 149],
  ["Podis", "Curry Leaf Karam", "Aromatic curry leaf and chilli blend for everyday meals.", 149],
  ["Spice Powders", "Cumin Powder", "Warm, aromatic cumin powder for everyday cooking.", 139],
  ["Spice Powders", "Coriander Powder", "Freshly aromatic coriander powder for curries and gravies.", 129],
  ["Oils", "Sesame Oil – 1 L", "Traditional sesame cooking oil. Store in a cool, dry place.", 349],
  ["Oils", "Neem Oil", "Neem oil for the uses specified on its product label.", 249],
  ["Oils", "Mustard Oil", "Bold, aromatic mustard oil for your pantry.", 299],
  ["Oils", "Groundnut Oil – 1 L", "Traditional groundnut oil for everyday kitchen use.", 299],
  ["Oils", "Flaxseed Oil", "A speciality oil with a naturally nutty character.", 399],
  ["Oils", "Cold-Pressed Sunflower Oil", "Cold-pressed sunflower oil for your kitchen.", 329],
  ["Oils", "Cold-Pressed Sesame Oil", "Traditional cold-pressed sesame oil.", 399],
  ["Oils", "Cold-Pressed Groundnut Oil", "Traditional cold-pressed groundnut oil.", 349],
  ["Oils", "Cold-Pressed Coconut Oil", "Naturally aromatic cold-pressed coconut oil.", 379],
  ["Podis", "Coconut Podi", "A roasted coconut podi to enjoy with rice and tiffin.", 149],
  ["Oils", "Coconut Oil – 500 ml", "Coconut oil for everyday household use.", 229],
  ["Pickles", "Chintakaya Pickle", "A tangy Andhra-style raw tamarind pickle.", 179],
  ["Snacks", "Chilli Fryums", "Crunchy fryums with a spicy chilli flavour.", 109],
  ["Spice Powders", "Chicken Masala", "An aromatic spice blend for chicken dishes.", 169],
  ["Spice Powders", "Chilli Flakes", "Crushed chilli flakes for an extra kick of heat.", 129],
  ["Snacks", "Chekkalu", "Traditional Andhra savoury rice crackers.", 129],
  ["Pickles", "Cauliflower Pickle", "A spiced cauliflower pickle for everyday meals.", 189],
  ["Oils", "Castor Oil", "Castor oil. Please follow the product label for intended use.", 199],
  ["Pickles", "Carrot Pickle", "A sweet and spicy carrot pickle.", 179],
  ["Pickles", "Capsicum Pickle", "A flavourful capsicum pickle with traditional spices.", 179],
  ["Pickles", "Cabbage Pickle", "A crunchy cabbage pickle with Andhra-style seasoning.", 179],
  ["Snacks", "Boondi Mixture", "A savoury mixture and teatime favourite.", 139],
  ["Snacks", "Boondi Laddu", "A traditional festive sweet.", 169],
  ["Spice Powders", "Biryani Masala", "A fragrant spice blend for biryani.", 179],
  ["Spice Powders", "Biryani Leaf Masala", "Aromatic whole-spice blend for biryani.", 189],
  ["Snacks", "Bellam Gavvalu", "Traditional jaggery-coated shell-shaped sweets.", 159],
  ["Podis", "Beerakaya Podi", "A traditional ridge-gourd podi.", 149],
  ["Snacks", "Banana Chips", "Crispy banana chips for teatime.", 129],
  ["Spice Powders", "Bajji Bonda Mix", "A ready spice and flour blend for bajji and bonda.", 139],
  ["Snacks", "Atukula Mixture", "A crunchy flattened-rice savoury mixture.", 129],
  ["Snacks", "Appalam", "Traditional crispy papad for meals.", 89],
  ["Oils", "Almond Oil", "Almond oil. Please follow the product label for intended use.", 499],
  ["Pickles", "Allam Pickle", "Aromatic ginger pickle with traditional spices.", 179]
];
const productDescriptions = {
  "Pickles":"A traditional Andhra-style favourite, prepared with a thoughtful blend of spices. A delicious companion to everyday meals.",
  "Spice Powders":"A fragrant kitchen essential made for flavourful everyday cooking. Add a spoonful to bring your recipes to life.",
  "Podis":"A much-loved South Indian table favourite. Enjoy with hot rice, ghee, idli or dosa.",
  "Oils":"A versatile kitchen essential for your everyday cooking. Store in a cool, dry place away from direct sunlight.",
  "Snacks":"A delicious teatime companion, perfect for sharing with family and friends. Keep sealed to retain freshness."
};
const productColors = {"Pickles":"#8b3c2c","Spice Powders":"#b86a2e","Podis":"#66734a","Oils":"#9a7838","Snacks":"#9a6548"};
const productImageByCategory = {
  "Pickles": "https://images.pexels.com/photos/35267279/pexels-photo-35267279.jpeg?auto=compress&cs=tinysrgb&w=900",
  "Spice Powders": "https://images.pexels.com/photos/6808976/pexels-photo-6808976.jpeg?auto=compress&cs=tinysrgb&w=900",
  "Podis": "https://images.pexels.com/photos/32830296/pexels-photo-32830296.jpeg?auto=compress&cs=tinysrgb&w=900",
  "Oils": "https://images.pexels.com/photos/32144893/pexels-photo-32144893.jpeg?auto=compress&cs=tinysrgb&w=900",
  "Snacks": "https://images.pexels.com/photos/11196935/pexels-photo-11196935.jpeg?auto=compress&cs=tinysrgb&w=900"
};
const slugify = n => n.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const sizeSets = {"Pickles":[["250 g",1],["500 g",1.9]],"Spice Powders":[["250 g",1],["500 g",1.9]],"Podis":[["250 g",1],["500 g",1.9]],"Oils":[["250 ml",1],["500 ml",1.9]],"Snacks":[["250 g",1],["500 g",1.9]]};
const priceFor = (base,m) => m===1 ? base : Math.round(base*m/5)*5-1; // sample pricing — replace with real prices
const products = productSeed.map((p,i)=>({id:i+1,category:p[0],name:p[1],description:productDescriptions[p[0]],price:p[3],size:sizeSets[p[0]][0][0],sizes:sizeSets[p[0]].map(([label,m])=>({label,price:priceFor(p[3],m)})),slug:slugify(p[1]),image:`assets/products/${slugify(p[1])}.jpg`,fallback:productImageByCategory[p[0]],color:productColors[p[0]],tag:i<8?"CUSTOMER FAVOURITE":"",featured:i<8}));
