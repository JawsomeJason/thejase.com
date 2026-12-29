const files = import.meta.glob("../pictures/*.avif", { eager: true, query: "?url", import: "default" });
export const picture = (name) => files[`../pictures/${name}.avif`];

const FIELDS = ["id", "name", "price", "loves", "seller", "category", "words", "material", "size", "condition"];

export const things = [
  ["antelope", "Red Antelope Head", 85, 21, "Aunt Opal’s Porch", "Wall Decor", "Papier-mache antelope that hung over our fireplace for thirty years.", "Papier-mache, lacquer", "11″ W x 24″ H", "Used, very good"],
  ["slipper-chairs", "Candy-Stripe Slipper Chairs", 640, 17, "June & Harlan", "Furniture", "A pair of low chairs, still in their first striped cotton.", "Walnut, cotton", "22″ W x 30″ H, each", "Used, good"],
  ["goblet", "Burgundy Pottery Goblet", 48, 6, "Wendell & Dot", "Kitchen & Dining", "Hand-thrown goblet with a carved zigzag band.", "Glazed stoneware", "4″ W x 8″ H", "Used, flawless"],
  ["zigzag-throw", "Zigzag Wool Throw", 120, 14, "June & Harlan", "Textiles", "Magenta and orange zigzags, woven thick enough for a porch in October.", "Wool", "50″ W x 66″ L", "Used, very good"],
  ["fan", "Red Desk Fan", 95, 33, "The Tin Parrot", "Decorative Accessories", "Four red blades and a hum you can sleep to.", "Enameled steel, brass", "13″ W x 16″ H", "Used, good"],
  ["pink-decanter", "Pink Glass Decanter", 58, 18, "Wendell & Dot", "Kitchen & Dining", "Pressed glass the color of lemonade, with its own stopper.", "Pressed glass", "5″ W x 13″ H", "Used, very good"],
  ["side-table", "Coral Bamboo Side Table", 210, 12, "Aunt Opal’s Porch", "Furniture", "Faux bamboo legs under a glossy coral top. It lived beside my reading chair.", "Lacquered wood", "20″ W x 22″ H", "Used, very good"],
  ["patchwork-throw", "Fringed Patchwork Throw", 88, 8, "June & Harlan", "Textiles", "Tangerine squares with a proper long fringe.", "Wool", "48″ W x 60″ L", "Used, very good"],
  ["books", "Three Red Cloth Books", 36, 4, "Mabel Clears House", "Books", "Picked for the color, kept for the smell.", "Cloth, paper", "6″ W x 9″ H, each", "Used, good"],
  ["fondue-pot", "Enamel Fondue Pot", 42, 11, "Mabel Clears House", "Kitchen & Dining", "Cherry enamel and a teak handle, ready for a crowd.", "Enameled steel, teak", "8″ W x 6″ H", "Used, good"],
  ["bowl", "Yellow Enamel Bowl", 28, 7, "Mabel Clears House", "Kitchen & Dining", "Chipped in all the right places.", "Enameled steel", "11″ W x 5″ H", "Used, good"],
  ["amber-decanter", "Amber Decanter", 64, 19, "Wendell & Dot", "Kitchen & Dining", "Cut glass that glows like whiskey, even when it is empty.", "Cut glass", "5″ W x 11″ H", "Used, flawless"],
  ["mushroom-lamp", "Brass Mushroom Lamp", 260, 41, "The Tin Parrot", "Lighting", "A heavy brass dome that throws a warm, low light.", "Brass", "14″ W x 19″ H", "Used, very good"],
  ["train-case", "Leather Train Case", 155, 16, "Otis’s Back Room", "Decorative Accessories", "Saddle leather with both straps, and the key.", "Leather, brass", "16″ W x 10″ H", "Used, good"],
  ["clock", "Starburst Clock", 185, 38, "Otis’s Back Room", "Wall Decor", "Walnut rays around a brass face, and it keeps time.", "Walnut, brass", "24″ across", "Used, very good"],
  ["peacock-chair", "Peacock Chair", 320, 29, "June & Harlan", "Furniture", "The widest rattan back on the block. Every child in the family has a photo in it.", "Rattan", "42″ W x 58″ H", "Used, very good"],
  ["ice-bucket", "Pineapple Ice Bucket", 92, 52, "The Tin Parrot", "Kitchen & Dining", "Brass pineapple, crown and all, for a very good party.", "Brass", "7″ W x 12″ H", "Used, very good"],
  ["mirror", "Sunburst Mirror", 240, 36, "Aunt Opal’s Porch", "Wall Decor", "Gilded wood, carved ray by ray.", "Gilded wood, glass", "28″ across", "Used, very good"],
  ["candlesticks", "Brass Candlesticks", 58, 13, "Mabel Clears House", "Decorative Accessories", "A pair in turned brass, with an honest patina.", "Brass", "4″ W x 9″ H, each", "Used, good"],
  ["necklace", "Fringe Bib Necklace", 110, 26, "Aunt Opal’s Porch", "Jewelry & Accessories", "Gold-tone fringe that moves when you do.", "Gold-tone metal", "17″ L", "Used, flawless"],
  ["vase", "Chartreuse Ribbed Vase", 72, 24, "Wendell & Dot", "Decorative Accessories", "A ribbed vase in a green that is nearly yellow.", "Glazed stoneware", "8″ W x 12″ H", "Used, flawless"],
  ["pillow", "Lime Dot Pillow", 45, 10, "June & Harlan", "Textiles", "Printed linen with dots as big as a saucer.", "Linen, cotton", "20″ W x 13″ H", "Used, very good"],
  ["armchairs", "Green Bamboo Armchairs", 780, 47, "Aunt Opal’s Porch", "Furniture", "Two lacquered armchairs with their patterned seats.", "Lacquered wood, cotton", "23″ W x 36″ H, each", "Used, very good"],
  ["malachite-box", "Malachite Box", 140, 34, "Aunt Opal’s Porch", "Decorative Accessories", "A round box banded in brass, every ring different.", "Malachite, brass", "5″ W x 2″ H", "Used, flawless"],
  ["telephone", "Rotary Telephone", 68, 28, "Otis’s Back Room", "Decorative Accessories", "It rings like it means it.", "Plastic, metal", "9″ W x 6″ H", "Used, good"],
  ["elephant", "Turquoise Elephant", 118, 44, "Aunt Opal’s Porch", "Decorative Accessories", "Trunk up, for luck, in a crackled turquoise glaze.", "Glazed ceramic", "14″ W x 12″ H", "Used, very good"],
  ["typewriter", "Portable Typewriter", 165, 31, "Otis’s Back Room", "Decorative Accessories", "Every key works. It wrote all of my letters home.", "Enameled steel", "12″ W x 6″ H", "Used, good"],
  ["desk-lamp", "Navy Gooseneck Lamp", 88, 15, "The Tin Parrot", "Lighting", "Bends to where you read, and stays there.", "Enameled steel, chrome", "7″ W x 18″ H", "Used, very good"],
  ["tumblers", "Six Cobalt Tumblers", 66, 23, "Wendell & Dot", "Kitchen & Dining", "Hand-blown, so no two are quite level.", "Blown glass", "3″ W x 6″ H, each", "Used, flawless"],
].map((row) => Object.fromEntries(row.map((value, at) => [FIELDS[at], value])));

export const thingOf = (id) => things.find((thing) => thing.id === id);
export const moreFrom = (thing) => things.filter(({ seller, id }) => seller === thing.seller && id !== thing.id).slice(0, 6);
