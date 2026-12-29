const root = document.querySelector('.fn-real'), $ = root.shadowRoot
const q1 = (s, el = $) => el.querySelector(s), all = (s, el = $) => [...el.querySelectorAll(s)]
const view = q1('.view'), page = q1('.page'), main = q1('.body'), say = q1('[role=status]'), field = q1('.find input')
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`)
const mmss = s => [s / 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':')
const span = m => !m ? '--' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr ${m % 60 ? m % 60 + ' min' : ''}`
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches
const fade = el => { if (!still()) el.animate({ opacity: [0, 1] }, 400) }
const PIC = { 'beat': new URL('./beat.avif', import.meta.url).href, 'bread': new URL('./bread.avif', import.meta.url).href, 'burger': new URL('./burger.avif', import.meta.url).href, 'cake': new URL('./cake.avif', import.meta.url).href, 'chicken': new URL('./chicken.avif', import.meta.url).href, 'cookies': new URL('./cookies.avif', import.meta.url).href, 'corn': new URL('./corn.avif', import.meta.url).href, 'eggs-toast': new URL('./eggs-toast.avif', import.meta.url).href, 'fish-tacos': new URL('./fish-tacos.avif', import.meta.url).href, 'flat': new URL('./flat.avif', import.meta.url).href, 'flip': new URL('./flip.avif', import.meta.url).href, 'folded': new URL('./folded.avif', import.meta.url).href, 'french-toast': new URL('./french-toast.avif', import.meta.url).href, 'frittata': new URL('./frittata.avif', import.meta.url).href, 'ham': new URL('./ham.avif', import.meta.url).href, 'mushroom-pasta': new URL('./mushroom-pasta.avif', import.meta.url).href, 'pancakes': new URL('./pancakes.avif', import.meta.url).href, 'penne': new URL('./penne.avif', import.meta.url).href, 'plate': new URL('./plate.avif', import.meta.url).href, 'pour': new URL('./pour.avif', import.meta.url).href, 'salad': new URL('./salad.avif', import.meta.url).href, 'scrambled': new URL('./scrambled.avif', import.meta.url).href, 'squash-soup': new URL('./squash-soup.avif', import.meta.url).href, 'tortilla': new URL('./tortilla.avif', import.meta.url).href, 'tortilla-soup': new URL('./tortilla-soup.avif', import.meta.url).href }
const from = { K: 'From Food Network Kitchens', M: 'Recipe courtesy of Food Network Magazine' }

const stem = w => w.replace(/^omelette/, 'omelet').replace(/ies?$/, 'y').replace(/oes$/, 'o').replace(/([^s])s$/, '$1')
const words = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f']/g, '').split(/[^a-z0-9]+/).filter(Boolean).map(stem)
const skip = new Set(words('a an and the of for with in on to recipe recipes my best easy'))
const R = `herb-omelet|Simple Herb Omelet|K|plate|5|38|5|6|Easy|1 to 2 servings|Eggs,Herbs|Main Dish|Omelet|French|breakfast brunch quick fast|3 large eggs;2 tablespoons milk;Pinch kosher salt and freshly ground black pepper;1 tablespoon unsalted butter;1 tablespoon chopped fresh parsley and chives|Crack the eggs into a small bowl. Add the milk, salt and pepper and beat with a fork until no streaks of white are left.//Melt the butter in a nonstick skillet over medium heat and swirl to coat the pan. Pour in the eggs in one slow stream and let them spread to the edge.//Cook without stirring until the edge is set and the top is still a little wet, about 3 minutes. Slide a spatula under one side, lift, and flip.//Cook the second side for 30 seconds. Slide the omelet onto a warm plate and scatter the herbs over the top.//Cook's Note: Turn the heat down if the butter browns before the eggs go in.
ham-cheddar|Ham and Cheddar Omelet|M|ham|4|52|10|8|Easy|2 servings|Cheese,Cheddar,Eggs,Meat,Ham|Main Dish|Omelet|American|breakfast brunch quick fast|6 large eggs;2 tablespoons water;Kosher salt and freshly ground black pepper;1 tablespoon unsalted butter;1 cup diced smoked ham;3/4 cup shredded sharp Cheddar|Beat the eggs with the water and season with salt and pepper.//Melt the butter in a 10-inch nonstick skillet over medium heat. Brown the ham for 2 minutes and move it to a plate.//Pour in the eggs. Pull the set edge toward the middle and tilt the pan so the wet egg runs under.//Scatter the ham and cheese over one half, fold, and cook 1 minute more. Cut in two to serve.
spanish-tortilla|Spanish Tortilla Omelet with Spinach|K|tortilla|5|21|15|30|Intermediate|6 servings|Eggs,Potato,Spinach,Onion|Main Dish|Spanish Tortilla|Spanish|tapas vegetarian brunch dinner party|1 pound waxy potatoes, thinly sliced;1 small onion, sliced;1/2 cup olive oil;8 large eggs;2 cups chopped spinach;1 teaspoon kosher salt|Cook the potatoes and onion slowly in the oil in a 10-inch skillet until tender, about 15 minutes. Drain, and save 2 tablespoons of the oil.//Beat the eggs with the salt. Fold in the potatoes, onion and spinach.//Return the saved oil to the skillet over medium-low heat. Add the egg mixture and cook until nearly set, about 10 minutes.//Set a plate over the skillet, turn the tortilla out, slide it back in and cook 4 minutes more. Cut into wedges.
tomato-frittata|Tomato and Red Pepper Frittata|K|frittata|4|17|10|25|Easy|4 to 6 servings|Eggs,Tomato,Peppers,Cheese|Main Dish|Frittata|Italian|omelet breakfast brunch vegetarian healthy|10 large eggs;1/4 cup whole milk;1/2 cup grated Parmesan;1 tablespoon olive oil;1 red bell pepper, diced;1 cup halved cherry tomatoes;Kosher salt|Heat the broiler. Whisk the eggs, milk, half of the Parmesan and a pinch of salt.//Soften the pepper in the oil in an ovenproof skillet, about 5 minutes. Pour in the eggs and cook over medium-low heat until the edge is set.//Lay the tomatoes on top and sprinkle with the remaining cheese.//Broil until puffed and golden, 3 to 4 minutes. Rest 5 minutes before slicing.
mushroom-swiss|Mushroom and Swiss Omelet|M|folded|4|29|10|12|Easy|1 serving|Eggs,Mushroom,Cheese|Main Dish|Omelet|American|breakfast quick vegetarian|1 1/2 tablespoons unsalted butter;1 cup sliced button mushrooms;3 large eggs;Kosher salt and freshly ground black pepper;1/3 cup shredded Swiss cheese|Melt half of the butter in a nonstick skillet over medium-high heat and brown the mushrooms, about 6 minutes. Move them to a bowl.//Beat the eggs with salt and pepper. Melt the remaining butter and pour in the eggs.//When the top is almost dry, add the mushrooms and cheese, fold over, and let the outside turn deep golden.
scallion-omelet|Scallion Omelet|K|flat|4|8|5|5|Easy|2 servings|Eggs,Onion|Main Dish|Omelet|Asian|breakfast quick fast low fat|4 large eggs;1 teaspoon soy sauce;3 scallions, thinly sliced;1 tablespoon vegetable oil|Beat the eggs with the soy sauce and stir in the scallions.//Heat the oil in a skillet over medium-high heat. Pour in the eggs and tilt to make a thin, even layer.//Flip when the underside is spotted with brown, about 2 minutes. Cook 1 minute more.
egg-white|Egg White Omelet with Tomatoes|K||4|11|5|4|Easy|1 serving|Eggs,Tomato,Herbs|Main Dish|Omelet|American|healthy low fat heart healthy breakfast vegetarian|4 large egg whites;Kosher salt;1 teaspoon olive oil;1/2 cup diced tomato;1 tablespoon torn basil|Whisk the egg whites with a pinch of salt until frothy.//Heat the oil in a small nonstick skillet over medium heat. Add the whites, cover, and cook until set, about 3 minutes.//Spoon the tomato and basil over one half and fold.
western-omelet|Western Omelet|M||5|44|10|10|Easy|2 servings|Eggs,Ham,Peppers,Onion|Main Dish|Omelet|Western|breakfast brunch|1 tablespoon unsalted butter;1/2 cup diced ham;1/4 cup diced green bell pepper;1/4 cup diced onion;5 large eggs;Kosher salt and freshly ground black pepper|Cook the ham, pepper and onion in the butter over medium heat until soft, about 5 minutes.//Beat the eggs with salt and pepper and pour them over the ham mixture.//Lift the edge as it sets. When the top is just moist, fold in half and slide onto a plate.
baked-omelet|Oven-Baked Omelet for Six|K||4|63|10|40|Easy|6 servings|Eggs,Cheese,Cheddar,Milk|Main Dish|Omelet|American|breakfast brunch crowd entertaining|Butter, for the dish;12 large eggs;1 cup whole milk;1 teaspoon kosher salt;2 cups shredded Cheddar;2 scallions, sliced|Heat the oven to 350 degrees F and butter a 9-by-13-inch baking dish.//Whisk the eggs, milk and salt. Stir in the cheese and scallions and pour into the dish.//Bake until the center no longer moves, 35 to 40 minutes. Cut into squares.
spinach-feta|Spinach and Feta Omelet|M||5|19|5|7|Easy|1 serving|Eggs,Spinach,Feta,Cheese|Main Dish|Omelet|Mediterranean|vegetarian breakfast quick healthy|2 teaspoons olive oil;2 cups baby spinach;3 large eggs;Freshly ground black pepper;1/4 cup crumbled feta|Wilt the spinach in half of the oil and press out the liquid.//Beat the eggs with pepper. Heat the remaining oil over medium heat and pour in the eggs.//Top with the spinach and feta, fold, and cook 1 minute.
bacon-potato|Bacon and Potato Omelet|M||4|33|10|25|Intermediate|2 servings|Eggs,Bacon,Potato|Main Dish|Omelet|American|breakfast brunch|4 slices bacon, chopped;1 small russet potato, diced;5 large eggs;Kosher salt;1 tablespoon chopped chives|Crisp the bacon in a skillet. Take it out and leave 1 tablespoon of the fat.//Brown the potato in the fat until tender, about 12 minutes.//Beat the eggs with a pinch of salt, pour over the potato and cook until nearly set. Add the bacon and chives and fold.
asparagus-omelet|Asparagus and Goat Cheese Omelet|K||4|6|10|8|Easy|2 servings|Eggs,Asparagus,Cheese|Main Dish|Omelet|French|vegetarian spring brunch|8 thin asparagus spears;1 tablespoon unsalted butter;5 large eggs;Kosher salt;2 ounces fresh goat cheese|Cook the asparagus in salted boiling water for 2 minutes. Drain and cut into short pieces.//Beat the eggs with salt. Melt the butter over medium heat, pour in the eggs and stir twice.//Add the asparagus and goat cheese, fold, and turn out onto a plate.
salmon-omelet|Smoked Salmon Omelet|M||0|0|5|5|Easy|1 serving|Eggs,Fish,Salmon,Cream Cheese|Main Dish|Omelet|American|brunch quick|3 large eggs;1 tablespoon unsalted butter;2 tablespoons cream cheese;2 ounces smoked salmon, torn;1 teaspoon chopped dill|Beat the eggs. Melt the butter in a small skillet over medium heat and pour in the eggs.//Dot with the cream cheese when the edge is set, about 2 minutes.//Add the salmon and dill, fold, and serve at once.
berry-omelet|Sweet Omelet with Strawberries|K||3|4|10|6|Intermediate|2 servings|Eggs,Strawberries,Fruit,Sugar|Dessert|Omelet|French|brunch|4 large eggs, separated;2 tablespoons sugar;1 tablespoon unsalted butter;1 cup sliced strawberries;Confectioners' sugar, for dusting|Beat the yolks with 1 tablespoon of the sugar. Whip the whites to soft peaks with the rest and fold into the yolks.//Cook in the butter over medium-low heat until puffed and golden underneath, about 4 minutes.//Spoon the berries on top, fold loosely and dust with confectioners' sugar.
feta-eggs|Soft Scrambled Eggs with Feta|K|scrambled|5|15|5|5|Easy|2 servings|Eggs,Feta,Cheese,Bread|Main Dish|Eggs|Mediterranean|breakfast quick vegetarian|6 large eggs;1 tablespoon olive oil;1/2 cup crumbled feta;Pinch red pepper flakes;Toasted country bread, for serving|Beat the eggs. Warm the oil in a skillet over low heat.//Add the eggs and stir slowly until soft curds form, about 4 minutes.//Fold in the feta and pepper flakes and serve with the bread.
eggs-toast|Scrambled Eggs on Grilled Toast|M|eggs-toast|4|12|5|8|Easy|2 servings|Eggs,Bread|Main Dish|Eggs|American|breakfast quick healthy|4 slices whole wheat bread;2 teaspoons olive oil;5 large eggs;2 tablespoons milk;Kosher salt|Brush the bread with the oil and grill until marked, 2 minutes a side.//Whisk the eggs, milk and salt. Cook over medium-low heat, stirring, until just set.//Spoon over the toast.
french-toast|Cinnamon French Toast|M|french-toast|5|71|10|15|Easy|4 servings|Eggs,Bread,Milk|Main Dish|French Toast|American|breakfast brunch|4 large eggs;1 cup whole milk;1 teaspoon ground cinnamon;8 slices sandwich bread;2 tablespoons unsalted butter|Whisk the eggs, milk and cinnamon in a wide dish. Soak the bread for 20 seconds a side.//Melt some of the butter in a large skillet over medium heat. Cook the bread in batches until golden, about 3 minutes a side.
pancakes|Buttermilk Pancakes with Berry Sauce|K|pancakes|5|88|10|20|Easy|4 servings|Flour,Eggs,Blueberries,Fruit|Main Dish|Pancake|American|breakfast brunch|2 cups all-purpose flour;2 tablespoons sugar;2 teaspoons baking powder;1/2 teaspoon baking soda;2 cups buttermilk;2 large eggs;3 tablespoons melted butter;2 cups frozen berries|Simmer the berries with 1 tablespoon of the sugar until syrupy, about 10 minutes.//Whisk the dry ingredients. Stir in the buttermilk, eggs and butter; a few lumps are fine.//Cook 1/4-cup scoops on a buttered griddle until bubbles break, flip, and cook 1 minute more. Serve with the sauce.
mushroom-pasta|Fettuccine with Mushrooms|K|mushroom-pasta|4|26|10|20|Easy|4 servings|Pasta,Mushroom,Garlic|Main Dish|Pasta|Italian|dinner weeknight vegetarian|1 pound fettuccine;3 tablespoons unsalted butter;1 pound cremini mushrooms, sliced;2 cloves garlic, sliced;1/4 cup grated Parmesan|Boil the pasta in salted water until al dente. Save 1 cup of the water.//Brown the mushrooms in the butter over high heat. Add the garlic and cook 1 minute.//Toss with the pasta, the Parmesan and enough of the water to coat.
penne|Chicken Penne with Pepper Cream Sauce|M|penne|4|35|5|20|Easy|4 servings|Pasta,Cream,Chicken|Main Dish|Pasta|Italian|dinner weeknight family|1 pound penne;1 tablespoon unsalted butter;1 cup diced cooked chicken;1 1/2 cups heavy cream;2 teaspoons cracked black pepper|Boil the penne until al dente and drain.//Warm the chicken in the butter. Add the cream and pepper and simmer until thick, about 6 minutes.//Stir in the penne and season with salt.
tomato-avocado-soup|Tomato and Tortilla Soup with Avocado|K|tortilla-soup|5|47|15|30|Easy|6 servings|Tomato,Avocado,Peppers|Appetizer|Soup|Mexican|dinner fall slow-cooker 50 soups|1 tablespoon vegetable oil;1 onion, chopped;1 jalapeno, minced;1 28-ounce can crushed tomatoes;4 cups chicken broth;3 corn tortillas, cut in strips;1 avocado, sliced|Soften the onion and jalapeno in the oil. Add the tomatoes and broth and simmer 25 minutes.//Crisp the tortilla strips in a hot dry skillet.//Ladle the soup over the strips and top with the avocado.
squash-soup|Roasted Squash Soup|K|squash-soup|5|54|15|50|Easy|4 to 6 servings|Squash,Pumpkin,Onion|Appetizer|Soup|American|fall dinner halloween thanksgiving vegetarian healthy 50 soups pumpkins|1 medium butternut squash, halved;2 tablespoons olive oil;1 onion, chopped;4 cups vegetable broth;Pinch ground nutmeg;Kosher salt|Roast the squash, cut-side down, at 400 degrees F until very soft, about 40 minutes.//Cook the onion in the oil until golden. Add the squash flesh, broth and nutmeg and simmer 10 minutes.//Puree until smooth and season with salt.
burger|Cheddar Burgers with Pickles|M|burger|5|92|10|10|Easy|4 servings|Beef,Meat,Cheddar,Cheese,Bread|Main Dish|Burger|American|dinner tailgating lunch sandwich family|1 1/2 pounds ground beef chuck;Kosher salt and freshly ground black pepper;4 slices Cheddar;4 soft buns, toasted;Dill pickle slices and lettuce, for serving|Shape the beef into 4 patties and season well.//Grill over high heat, 4 minutes on the first side and 3 on the second. Add the cheese for the last minute.//Serve on the buns with the pickles and lettuce.
fish-tacos|Fish Tacos with Lime Cream|K|fish-tacos|5|40|20|10|Easy|4 servings|Fish,Tilapia,Cabbage,Lime|Main Dish|Tacos|Mexican|dinner quick weeknight healthy tailgating easy mexican|1 pound tilapia fillets;1 tablespoon chili powder;1/2 cup sour cream;Juice of 1 lime;2 cups shredded red cabbage;8 small flour tortillas|Rub the fish with the chili powder and salt. Stir the sour cream with the lime juice.//Cook the fish in a hot oiled skillet until it flakes, about 3 minutes a side.//Fill the warm tortillas with the fish and cabbage and drizzle with the cream.
steak-fajitas|One-Pan Steak Fajitas|M|chicken|4|31|15|12|Easy|4 servings|Beef,Meat,Peppers,Onion|Main Dish|Fajitas|Mexican|dinner one-pot weeknight quick tailgating|1 1/2 pounds sirloin, thinly sliced;2 teaspoons ground cumin;2 tablespoons vegetable oil;3 bell peppers, sliced;1 red onion, sliced|Toss the steak with the cumin and 1 teaspoon salt.//Sear in half of the oil over high heat, 2 minutes. Take it out.//Char the peppers and onion in the rest of the oil, 6 minutes. Return the steak and toss.
chocolate-cake|Double Chocolate Layer Cake|K|cake|5|120|25|35|Intermediate|12 servings|Chocolate,Flour,Sugar|Dessert|Cake|American|birthday holiday halloween|1 3/4 cups all-purpose flour;1 1/2 cups sugar;3/4 cup cocoa powder;2 teaspoons baking soda;1 cup hot coffee;1 cup buttermilk;2 large eggs;1/2 cup vegetable oil;Chocolate frosting|Heat the oven to 350 degrees F. Butter and flour two 9-inch pans.//Whisk the dry ingredients. Beat in the buttermilk, eggs and oil, then the coffee.//Bake until a toothpick comes out clean, 30 to 35 minutes. Cool, fill and frost.
country-bread|Crusty Round Loaf|K|bread|4|23|20|45|Intermediate|1 loaf|Bread,Flour|Side Dish|Bread|European|baking|3 1/2 cups bread flour;2 teaspoons kosher salt;1 teaspoon instant yeast;1 1/2 cups warm water|Stir everything into a rough dough. Cover and let rise overnight.//Fold the dough into a round, dust with flour and rest 1 hour.//Bake in a hot covered pot at 450 degrees F for 30 minutes. Uncover and bake 15 minutes more.
raisin-cookies|Soft Raisin Cookies|M|cookies|4|37|15|12|Easy|24 cookies|Raisins,Flour,Sugar,Fruit|Dessert|Cookies|American|baking family caramel|1 cup unsalted butter, softened;1 cup light brown sugar;2 large eggs;2 1/2 cups all-purpose flour;1 teaspoon baking soda;1 cup raisins|Cream the butter and sugar. Beat in the eggs.//Stir in the flour, baking soda and a pinch of salt, then the raisins.//Bake scoops at 350 degrees F until the edges are golden, about 12 minutes.
chopped-salad|Chopped Tomato and Corn Salad|K|salad|4|14|15|0|Easy|4 servings|Tomato,Corn,Lettuce,Vegetables|Side Dish|Salad|American|healthy vegetarian lunch summer low fat|2 cups chopped tomatoes;1 cup corn kernels;1 cup shredded carrots;1 cup shredded red cabbage;4 cups torn lettuce;1/4 cup vinaigrette|Layer the lettuce, cabbage and carrots in a wide bowl.//Top with the tomatoes and corn.//Toss with the vinaigrette just before serving.
corn-queso|Corn and Queso Fresco Salad|M|corn|5|18|10|8|Easy|4 servings|Corn,Cheese,Vegetables|Side Dish|Salad|Mexican|vegetarian summer tailgating|4 ears corn, shucked;1 tablespoon unsalted butter;6 ounces queso fresco, diced;1/2 teaspoon chili powder;Juice of 1/2 lime|Cut the kernels from the cobs and cook in the butter over high heat until browned in spots.//Cool 5 minutes. Toss with the cheese, chili powder and lime juice.
lemon-chicken|Weeknight Lemon Chicken|K||5|76|10|30|Easy|4 servings|Chicken,Lemon,Garlic|Main Dish|Chicken|American|dinner quick breast one-pot family|4 boneless chicken breasts;2 tablespoons olive oil;3 cloves garlic, smashed;1 cup chicken broth;1 lemon, sliced|Season the chicken and brown it in the oil, 4 minutes a side.//Add the garlic, broth and lemon. Cover and simmer until cooked through, about 15 minutes.//Boil the sauce until it coats a spoon.
quesadillas|Quick Chicken Quesadillas|M||4|28|10|10|Easy|4 servings|Chicken,Cheese,Peppers|Main Dish|Quesadilla|Mexican|quick lunch breast tailgating family|2 cups shredded cooked chicken;2 cups shredded Monterey Jack;1/4 cup chopped pickled jalapenos;8 flour tortillas|Scatter the cheese, chicken and jalapenos over 4 tortillas and cover with the rest.//Cook in a dry skillet over medium heat until crisp and melted, about 2 minutes a side. Cut into wedges.
garlic-shrimp|Garlic Shrimp with Parsley|K||5|58|15|6|Easy|4 servings|Shrimp,Shellfish,Garlic,Herbs|Appetizer|Shrimp|Spanish|quick dinner tapas low fat|1 1/2 pounds large shrimp, peeled;1/4 cup olive oil;5 cloves garlic, sliced;Pinch red pepper flakes;2 tablespoons chopped parsley|Warm the oil, garlic and pepper flakes over medium heat until the garlic is pale gold.//Add the shrimp and cook until pink, about 2 minutes a side. Stir in the parsley.
turkey-chili|Turkey and White Bean Chili|M||4|66|15|45|Easy|8 servings|Turkey,Beans,Peppers|Main Dish|Chili|Southwestern|fall dinner slow-cooker one-pot tailgating healthy 8 chili recipes|1 tablespoon olive oil;1 onion, chopped;1 1/2 pounds ground turkey;2 tablespoons chili powder;2 15-ounce cans white beans;3 cups chicken broth|Soften the onion in the oil. Add the turkey and brown it.//Stir in the chili powder, beans and broth and simmer 35 minutes. Season with salt.
apple-crisp|Skillet Apple Crisp|K||5|81|20|40|Easy|6 servings|Apple,Fruit,Oats,Sugar|Dessert|Crisp|American|fall thanksgiving holiday apples galore caramel|6 tart apples, sliced;1/2 cup sugar;1 cup rolled oats;3/4 cup all-purpose flour;1/2 cup cold butter, diced|Toss the apples with half of the sugar in a 10-inch ovenproof skillet.//Rub the oats, flour, butter and remaining sugar into clumps and scatter over the apples.//Bake at 375 degrees F until bubbling, about 40 minutes.
pork-chops|Pan-Fried Pork Chops with Pears|M||4|22|10|20|Easy|4 servings|Pork,Meat,Pear,Fruit|Main Dish|Pork|American|dinner fall quick weeknight 5 pork chops|4 bone-in pork chops;1 tablespoon olive oil;2 firm pears, sliced;1 tablespoon unsalted butter;1/2 cup apple cider|Season the chops and brown them in the oil, 5 minutes a side. Move to a plate.//Cook the pears in the butter until golden. Add the cider and boil until syrupy.//Return the chops and turn to coat.
lasagna|Weeknight Lasagna|K||5|0|20|50|Easy|8 servings|Pasta,Beef,Tomato,Cheese|Main Dish|Lasagna|Italian|comfort family dinner|1 pound ground beef;3 cups marinara sauce;15 ounces ricotta;1 large egg;9 no-boil lasagna noodles;3 cups shredded mozzarella|Brown the beef, drain, and stir in the sauce. Mix the ricotta with the egg.//Layer sauce, noodles, ricotta and mozzarella three times in a 9-by-13-inch dish.//Bake, covered, at 375 degrees F for 40 minutes. Uncover for the last 10 and rest before cutting.
brownies|Chewy Fudge Brownies|M||5|0|10|30|Easy|16 brownies|Chocolate,Flour,Sugar,Eggs|Dessert|Brownies|American|comfort baking family|1/2 cup unsalted butter;6 ounces semisweet chocolate;1 cup sugar;2 large eggs;3/4 cup all-purpose flour|Melt the butter and chocolate together. Stir in the sugar, then the eggs.//Fold in the flour and a pinch of salt. Spread in a lined 8-inch pan.//Bake at 350 degrees F until just set, about 30 minutes. Cool before cutting.
pizza|Skillet Margherita Pizza|K||4|0|15|15|Easy|2 to 4 servings|Tomato,Cheese,Mozzarella,Bread|Main Dish|Pizza|Italian|dinner family vegetarian tailgating|1 pound pizza dough;1/2 cup crushed tomatoes;8 ounces fresh mozzarella, sliced;Basil leaves;Olive oil|Press the dough into an oiled ovenproof skillet and brown the bottom over medium heat, 4 minutes.//Top with the tomatoes and cheese. Bake at 500 degrees F until blistered, about 10 minutes. Add the basil.
meatloaf|Glazed Meatloaf|M||4|0|15|60|Easy|6 servings|Beef,Meat,Onion,Bread|Main Dish|Meatloaf|American|comfort family dinner|1 onion, grated;3/4 cup breadcrumbs;1/2 cup milk;2 pounds ground beef;2 large eggs;1/2 cup ketchup;2 tablespoons brown sugar|Soak the breadcrumbs in the milk. Mix with the onion, beef, eggs and 2 teaspoons salt and shape into a loaf.//Stir the ketchup with the sugar and brush over the top.//Bake at 350 degrees F for 1 hour. Rest 10 minutes.
mac-cheese|Stovetop Macaroni and Cheese|K||5|0|5|20|Easy|4 servings|Pasta,Cheese,Cheddar,Milk|Main Dish|Macaroni and Cheese|American|comfort family quick lunch|1 pound elbow macaroni;2 tablespoons unsalted butter;2 tablespoons all-purpose flour;2 1/2 cups milk;3 cups shredded sharp Cheddar|Boil the macaroni and drain.//Cook the butter and flour for 1 minute. Whisk in the milk and simmer until it coats a spoon.//Melt in the cheese off the heat and stir in the macaroni.
caramel-apples|Classic Caramel Apples|M||5|0|15|15|Intermediate|6 apples|Apple,Fruit,Sugar,Cream|Dessert|Candy|American|halloween holiday fall|6 small tart apples;6 wooden sticks;1 pound soft caramels;2 tablespoons heavy cream;1 cup chopped peanuts|Push a stick into each apple and line a pan with buttered parchment.//Melt the caramels with the cream over low heat, stirring.//Dip the apples, let the extra drip off, roll in the peanuts and chill until set.
noodle-soup|Chicken Noodle Soup|K||5|0|15|40|Easy|6 servings|Chicken,Pasta,Carrots,Onion|Main Dish|Soup|American|comfort family fall dinner|1 1/2 pounds bone-in chicken thighs;8 cups chicken broth;3 carrots, sliced;2 celery stalks, sliced;1 onion, chopped;6 ounces egg noodles|Simmer the chicken in the broth until tender, about 25 minutes. Shred the meat.//Add the vegetables to the broth and cook 10 minutes. Stir in the noodles until tender, then the chicken.
roast-chicken|Sunday Roast Chicken|M||5|0|10|75|Easy|4 servings|Chicken,Lemon,Herbs|Main Dish|Chicken|American|comfort dinner holiday family|1 4-pound chicken;1 lemon, halved;4 sprigs thyme;2 tablespoons softened butter;Kosher salt|Dry the chicken well and salt it inside and out. Put the lemon and thyme inside and rub the butter over the skin.//Roast at 425 degrees F until the juices run clear, about 1 hour 15 minutes. Rest 15 minutes.
mashed-potatoes|Buttery Mashed Potatoes|K||5|0|10|25|Easy|6 servings|Potato,Milk,Vegetables|Side Dish|Potatoes|American|comfort thanksgiving holiday vegetarian fall|2 1/2 pounds Yukon gold potatoes;1/2 cup unsalted butter;3/4 cup warm milk;Kosher salt|Boil the potatoes in salted water until very tender, about 20 minutes. Drain and let them steam dry.//Mash with the butter, then beat in the milk and season with salt.`.trim().split('\n').map(line => {
  const [id, title, by, pic, stars, count, prep, cook, level, yields, ing, part, dish, cuisine, kw, list, steps] = line.split('|')
  const r = { id, title, by: from[by], pic, stars: +stars, count: +count, prep: +prep, cook: +cook, level, yields, ing: ing.split(','), part, dish, cuisine, list: list.split(';'), steps: steps.split('//') }
  r.strong = new Set(words(title)); r.mid = new Set(words([ing, part, dish, cuisine].join(' '))); r.weak = new Set(words(kw + ' ' + level))
  return r
})
const byId = Object.fromEntries(R.map(r => [r.id, r]))
const V = {
  herb: { t: 'Simple Herb Omelet', d: 'Beat, pour and flip a tender omelet in under ten minutes.', pic: 'plate', a: 0, b: 27.1, r: 'herb-omelet' },
  beat: { t: 'How to Beat Eggs', d: 'Use a fork and stop when the streaks of white are gone.', pic: 'beat', a: 0, b: 6.45, r: 'feta-eggs' },
  pour: { t: 'Setting the Eggs', d: 'Pour in one slow stream and let the eggs find the edge of the pan.', pic: 'pour', a: 6.55, b: 14.6, r: 'western-omelet' },
  flip: { t: 'How to Flip an Omelet', d: 'Slide the spatula under one side, lift, and turn it over in one move.', pic: 'flip', a: 14.7, b: 24.1, r: 'scallion-omelet' }
}
const len = v => mmss(Math.round(v.b - v.a))
const videoOf = r => Object.keys(V).find(k => V[k].r === r.id)
const REV = {
  'herb-omelet': [['Anonymous', '', '10-03-2010', 5, 'So Simple', 'My first omelet that did not turn into scrambled eggs. Watching the video before I started helped with the flip.'], ['Dawn', 'Toledo, OH', '09-26-2010', 5, 'Sunday Breakfast', 'We make this every weekend now. I use whatever herbs are left in the garden.'], ['Ray', 'Mesa, AZ', '09-12-2010', 4, 'Good Basic Recipe', 'Turned out great, but my pan was too hot the first time. Keep it at medium.']]
}
;`ham-cheddar|Carol, Akron, OH|09-19-2010|5|Diner Style|Browning the ham first makes all the difference. Tastes like our corner diner.
ham-cheddar|Anonymous|08-22-2010|3|Too Much Cheese|I would use half the Cheddar next time, but my son ate every bite.
spanish-tortilla|Luis, Tampa, FL|10-02-2010|5|Like Home|The slow potatoes are worth the wait. Even better cold the next day.
tomato-frittata|Beth, Salem, OR|09-05-2010|4|Garden Tomatoes|Used up the last tomatoes from the garden. Watch it closely under the broiler.
mushroom-swiss|Jo, Lansing, MI|09-28-2010|4|Brown the Mushrooms|Do not rush the mushrooms. They need all six minutes.
scallion-omelet|Anonymous|08-30-2010|4|Fast Lunch|On the table in ten minutes with leftover rice.
egg-white|Terri, Plano, TX|09-14-2010|4|Light and Good|The basil keeps it from being boring.
western-omelet|Hank, Boise, ID|10-04-2010|5|Saturday Regular|I dice the ham and peppers on Friday night and breakfast makes itself.
western-omelet|Anonymous|09-11-2010|5|Classic|Just what a Western should be.
baked-omelet|Marge, Erie, PA|09-26-2010|4|Church Brunch|Doubled it for forty people. Mine needed 50 minutes in the oven.
spinach-feta|Nia, Durham, NC|10-01-2010|5|Weekday Favorite|Squeeze the spinach dry or it gets watery.
bacon-potato|Anonymous|08-15-2010|4|Hearty|Took longer than 12 minutes to brown my potato, but worth it.
asparagus-omelet|Kay, Provo, UT|06-06-2010|4|Spring Supper|Lovely with a green salad.
berry-omelet|Anonymous|07-04-2010|3|Different|Pretty, but I like my omelets savory.
feta-eggs|Sam, Reno, NV|09-09-2010|5|Low and Slow|Low heat is the trick. So creamy.
eggs-toast|Anonymous|08-08-2010|4|Good on the Grill|We made these at the campground.
french-toast|Dee, Macon, GA|10-03-2010|5|Kids Ask for It|Day-old bread works best.
french-toast|Anonymous|09-12-2010|4|Nice Cinnamon|I added a little vanilla.
pancakes|Joan, Bangor, ME|09-25-2010|5|Fluffy|Lumps in the batter really are fine.
mushroom-pasta|Will, Madison, WI|09-20-2010|4|Save the Water|The pasta water makes the sauce.
penne|Anonymous|08-29-2010|4|Rich|Too rich for a big plate, perfect as a small one.
tomato-avocado-soup|Rosa, Tucson, AZ|10-05-2010|5|So Good|Crisp the tortillas right before you serve.
squash-soup|Ellen, Troy, NY|10-10-2010|5|First Cold Night|The nutmeg is just enough. Froze half of it.
squash-soup|Anonymous|10-07-2010|4|Smooth|I blended it twice.
burger|Mike, Omaha, NE|09-06-2010|5|Labor Day Hit|Chuck is the right beef for this.
fish-tacos|Gina, Mobile, AL|08-21-2010|5|Lime Cream|I put the lime cream on everything now.
steak-fajitas|Anonymous|09-02-2010|4|Hot Pan|Get the pan really hot and do it in two batches.
chocolate-cake|Lorna, Peoria, IL|10-08-2010|5|Birthday Cake|The coffee does not taste like coffee, it just makes it more chocolate.
chocolate-cake|Anonymous|09-18-2010|5|Moist|Still moist on day three.
country-bread|Al, Butte, MT|09-15-2010|4|Overnight Dough|My first real loaf. Dust the pot with cornmeal.
raisin-cookies|Fran, Dayton, OH|10-01-2010|4|Soft|Pull them out while the middle still looks wet.
chopped-salad|Anonymous|07-18-2010|4|Colorful|Good for a potluck.
corn-queso|Pilar, El Paso, TX|08-14-2010|5|Summer Corn|Char the corn a little longer than it says.
lemon-chicken|Ann, Fargo, ND|09-30-2010|5|Every Week|The sauce is great over rice.
quesadillas|Anonymous|09-22-2010|4|After School|Used leftover roast chicken.
garlic-shrimp|Joe, Ocean City, NJ|08-28-2010|5|Have Bread Ready|You will want bread for the oil.
turkey-chili|Deb, Duluth, MN|10-09-2010|4|Game Day|Better the second day.
apple-crisp|Ruth, Yakima, WA|10-06-2010|5|Apple Season|I used three kinds of apples.
pork-chops|Anonymous|09-27-2010|4|Pears Were a Surprise|My husband asked for seconds.
lasagna|Tina, Utica, NY|09-19-2010|5|No Boiling|I will never boil lasagna noodles again.
brownies|Anonymous|09-10-2010|5|Chewy Edges|Everyone fought over the corners.
pizza|Drew, Eugene, OR|08-27-2010|4|Crisp Bottom|Starting it on the stove really works.
meatloaf|Bev, Tulsa, OK|09-13-2010|4|Good Glaze|Sandwiches the next day were even better.
mac-cheese|Anonymous|10-02-2010|5|No Box Needed|As fast as the box.
caramel-apples|Jill, Salem, MA|10-10-2010|5|Halloween Party|Wash the wax off the apples first or the caramel slides.
noodle-soup|Peg, Flint, MI|10-04-2010|5|Sick Day Soup|Made it for a house full of colds.
roast-chicken|Tom, Ames, IA|09-26-2010|5|Crisp Skin|Dry the skin well. That is the whole secret.
mashed-potatoes|Anonymous|10-07-2010|5|Practice for Thanksgiving|Warm the milk. It matters.`.split('\n').forEach(line => {
  const [id, who, when, n, head, text] = line.split('|'), [name, ...place] = who.split(', ')
  ;(REV[id] ||= []).push([name, place.join(', '), when, +n, head, text])
})
const reviews = r => REV[r.id] || []
for (const r of R) { const a = reviews(r); r.count = a.length; r.stars = a.length ? Math.round(a.reduce((x, y) => x + y[3], 0) / a.length) : 0 }

const PAGE = 12, SORT = ['Relevancy', 'Easy', 'Rating', 'With Photo', 'Cook Time'], ease = { Easy: 0, Intermediate: 1, Difficult: 2 }
const FACETS = [['Meal Part', r => [r.part]], ['Dish', r => [r.dish]], ['Cuisine', r => [r.cuisine]], ['Main Ingredient', r => r.ing]]
function search(q) {
  const w = [...new Set(words(q))].filter(x => !skip.has(x))
  if (!w.length) return words(q).length || !q.trim() ? [...R] : []
  const near = (set, x) => set.has(x) || x.length > 3 && [...set].some(y => y.startsWith(x))
  const hits = R.map((r, i) => {
    const s = w.map(x => near(r.strong, x) ? 6 : near(r.mid, x) ? 3 : near(r.weak, x) ? 1 : 0)
    return { r, i, n: s.filter(Boolean).length, s: s.reduce((a, b) => a + b) }
  }).filter(h => h.n)
  const full = hits.filter(h => h.n === w.length)
  return (full.length ? full : hits).sort((a, b) => b.n - a.n || b.s - a.s || a.i - b.i).map(h => h.r)
}
function sorted(list, by) {
  const key = { Easy: r => ease[r.level], Rating: r => -r.stars, 'With Photo': r => r.pic ? 0 : 1, 'Cook Time': r => r.cook }[by]
  return key ? list.toSorted((a, b) => key(a) - key(b)) : list
}

const link = (attr, text) => `<a role="link" tabindex="0" ${attr}>${text}</a>`
const toR = (r, text = r.title) => link(`data-r="${r.id}"`, text), toQ = (q, text = q) => link(`data-q="${esc(q)}"`, esc(text)), toV = (k, text = V[k].t) => link(`data-v="${k}"`, text)
const img = (n, alt = '', w = 384, h = 288) => `<img src="${PIC[n]}" alt="${alt}" width="${w}" height="${h}">`
const stars = (n, label = true) => `<span class="st"${label ? ` role="img" aria-label="Rated: ${n} stars out of 5"` : ''}>${[1, 2, 3, 4, 5].map(i => `<i${i <= n ? ' class="f"' : ''}></i>`).join('')}</span>`
const dd = (name, options, value, label = name, cls = '') => `<div class="dd ${cls}" data-dd="${name}"><button type="button" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-label="${label}: ${value}">${value}</button><ul class="pop" role="listbox" aria-label="${label}" hidden>${options.map(o => `<li role="option" tabindex="-1" aria-selected="${o === value}">${o}</li>`).join('')}</ul></div>`
const acco = (title, rows, open) => `<button type="button" aria-expanded="${!!open}">${title}</button><div class="panel"><div class="pad">${rows}</div></div>`
const lis = a => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`, dots = a => lis(a).replace('<ul', '<ul class="dots"')
const popular = () => `<div class="pod acco"><h3 class="dark">Food Network’s Most Popular</h3>${acco('Recipes', lis(['burger', 'chocolate-cake', 'pancakes', 'apple-crisp', 'lemon-chicken'].map(i => toR(byId[i]))), true)}${acco('Videos', lis(Object.keys(V).map(k => `${toV(k)} <small>(${len(V[k])})</small>`)))}${acco('Topics', lis(['Eggs', 'Breakfast', 'Soup', 'Apple', 'Pasta'].map(t => toQ(t))))}</div>`

const MEALS = { Breakfast: ['Eggs', 'Bacon', 'Bread', 'Cheese', 'Fruit', 'Meat', 'Vegetables'], Lunch: ['Salad', 'Sandwich', 'Soup', 'Pasta'], Dinner: ['Beef', 'Chicken', 'Pasta'] }, TIMES = ['15 minutes or less', '30 minutes or less', '45 minutes or less']
let qm = ['Dinner', 'Chicken', TIMES[1]]
const quick = () => `<div class="qmbox">${[['I want to make', Object.keys(MEALS)], ['With', MEALS[qm[0]]], ['Ready in', TIMES]].map(([l, o], i) => `<div class="qm"><span>${l}:</span>${dd('qm' + i, o, qm[i], l)}</div>`).join('')}<button type="button" class="btn" data-find style="margin:10px auto 4px">Find</button></div>`
const quickMeals = () => `<div class="pod acco">${acco('Quick Meals', quick(), true)}${acco('In Season Now', lis(['Apples', 'Pears', 'Pumpkins', 'Squash'].map(t => toQ(t))))}</div>`

const TOP = [['Weekend Eggs', ['western-omelet', 'spanish-tortilla', 'spinach-feta', 'feta-eggs', 'tomato-frittata', 'mushroom-swiss', 'herb-omelet', 'ham-cheddar', 'baked-omelet', 'french-toast']], ['Fall Soups', ['squash-soup', 'noodle-soup', 'tomato-avocado-soup', 'turkey-chili']], ['Comfort Food', ['lasagna', 'meatloaf', 'mac-cheese', 'roast-chicken', 'mashed-potatoes', 'brownies']]]
const ten = i => TOP[i][1].map(x => `<li>${toR(byId[x])}</li>`).join('')
const LENS = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="3"><circle cx="8" cy="8" r="5.5"/><path d="m12 12 6 5" stroke-width="4"/></svg>'
const SCREENS = {
  results(s) {
    const found = s.time ? search(s.q).filter(r => r.cook <= s.time) : search(s.q)
    const hits = sorted(found.filter(r => s.pick.every(([f, v]) => FACETS[f][1](r).includes(v))), s.sort)
    const pages = Math.ceil(hits.length / PAGE), n = Math.min(s.n, Math.max(pages, 1)), first = (n - 1) * PAGE
    const facets = FACETS.map(([name, get], f) => {
      const c = {}; hits.forEach(r => get(r).forEach(v => { c[v] = (c[v] || 0) + 1 }))
      const rows = Object.entries(c).filter(([v]) => !s.pick.some(p => p[0] === f && p[1] === v)).sort((a, b) => b[1] - a[1])
      return rows.length ? `<h4>${name}</h4><ul class="dots">${rows.map(([v, k]) => `<li>${link(`data-pick="${f}|${v}"`, v)} <small>(${k})</small></li>`).join('')}</ul>` : ''
    }).join('')
    const vids = Object.keys(V).filter(k => hits.some(r => r.id === V[k].r) || words(s.q).some(w => words(V[k].t).includes(w))).slice(0, 3)
    const go = (k, t) => link(`data-n="${k}"`, t)
    return { title: `We found ${hits.length} result${hits.length === 1 ? '' : 's'} for "${s.q}"`, html: `<div class="two"><div class="srch"><h1 class="wide">Search</h1><div class="fnd"><h2 tabindex="-1">We found ${hits.length} result${hits.length === 1 ? '' : 's'}${s.q ? ` for "${esc(s.q)}"` : ''}</h2><p>${hits.length ? `Showing ${first + 1}-${Math.min(first + PAGE, hits.length)} of ${hits.length}` : ''}</p>${hits.length ? `<div style="display:flex;align-items:center;gap:6px"><span class="minor">Sort by:</span>${dd('sort', SORT, s.sort, 'Sort by')}</div>` : ''}</div>
<div class="cols">${found.length ? `<div class="fil"><h3>Narrow Results:</h3><h4 class="ys">Your Selections:</h4><div class="y">${s.pick.length ? `<ul>${s.pick.map(([, v], i) => `<li>${v}<button class="x" data-drop="${i}" aria-label="Remove ${v}">×</button></li>`).join('')}</ul>` : 'To narrow your search results select a filter below.'}</div>${facets}</div>` : '<div></div>'}<div><ol>${hits.slice(first, first + PAGE).map((r, i) => `<li class="res"><b>${first + i + 1}.</b><div class="info"><h3>${toR(r)}</h3><p>${r.by}</p><p>Ingredients: ${r.ing.map(t => toQ(t)).join(', ')}</p><ul class="ct"><li><b>Cook Time</b>${r.cook ? r.cook + ' mins' : ''}</li><li><b>Level</b>${r.level}</li></ul></div><div>${r.pic ? link(`data-r="${r.id}" aria-label="${r.title}"`, img(r.pic)) : ''}${r.count ? `${stars(r.stars)}<a class="cnt" role="link" tabindex="0" data-r="${r.id}" data-tab="reviews">${r.count} rating${r.count === 1 ? '' : 's'}</a>` : ''}</div></li>`).join('')}</ol>${pages > 1 ? `<div class="pagi">${n > 1 ? go(n - 1, '« Previous') : '<span>« Previous</span>'}${Array.from({ length: pages }, (_, i) => i + 1 === n ? `<b aria-current="page">${n}</b>` : go(i + 1, i + 1)).join('')}${n < pages ? go(n + 1, 'Next »') : '<span>Next »</span>'}</div>` : ''}</div></div></div>
<aside class="side"><p class="ad">Advertisement</p>${vids.length ? `<div class="pod"><h3>Featured Videos</h3><div class="in"><ul class="fv">${vids.map(k => `<li>${link(`data-v="${k}" aria-label="${V[k].t}"`, img(V[k].pic))}<div>${toV(k)}<small>(${len(V[k])})</small></div></li>`).join('')}</ul><p class="more">${link('data-go="lib"', 'Browse More Videos')}</p></div></div>` : ''}${quickMeals()}${popular()}</aside></div>` }
  },
  recipe(s) {
    const r = byId[s.id], k = videoOf(r), rs = reviews(r), tab = s.tab || 'recipe'
    const like = R.filter(x => x !== r && (x.dish === r.dish || x.ing[0] === r.ing[0])).slice(0, 5), next = R.find(x => x !== r && x.dish === r.dish && x.pic) || like[0]
    const t = (id, text, n) => tab === id ? `<li><span class="btn sel" aria-current="page">${text}${n ? `<small>(${n})</small>` : ''}</span></li>` : `<li><button type="button" class="btn" data-r="${r.id}" data-tab="${id}">${text}${n ? `<small>(${n})</small>` : ''}</button></li>`
    const head = `<div class="rh"><h1 tabindex="-1">${r.title}</h1><p>${r.by}</p><div class="rt">${r.count ? stars(r.stars) : ''}<p style="margin:0">${link(`data-r="${r.id}" data-tab="reviews" data-rate`, 'Rate it')} &nbsp; ${rs.length ? `${link(`data-r="${r.id}" data-tab="reviews"`, 'Read users’ reviews')} (${rs.length})` : ''}</p></div></div><ul class="tn">${t('recipe', 'Recipe')}${t('reviews', 'Comments &amp; Reviews', rs.length)}${k ? t('video', 'Videos', 1) : ''}</ul>`
    const rev = a => a.map(([who, where, when, n, h, text]) => `<li class="rev"><aside><b>${who}</b><span>${where}</span> <span>${when}</span></aside><div><h3>${h}</h3><div class="q">${stars(n)}<p>${text}</p></div></div></li>`).join('')
    const about = `<h3>All About…</h3><div class="in">${dots([...new Set([...r.ing, r.dish])].slice(0, 5).map(t => toQ(t)))}</div>`
    const bodies = {
      recipe: () => `<div class="rc"><div class="rl">${r.pic ? `<figure>${img(r.pic, r.title)}<figcaption>Photo: ${r.title}</figcaption></figure>` : ''}<div class="pod"><h3>Recipes Like This</h3><div class="in">${lis(like.map(x => toR(x)))}</div>${about}</div></div><div class="rr"><ul class="facts"><li><button type="button" aria-expanded="false" data-tip="times">Cook Time:</button> ${span(r.cook)}</li><li><b>Level:</b> ${r.level}</li><li><b>Yield:</b> ${r.yields}</li></ul><div class="tip pop" data-tipbox="times" style="left:14px;top:30px" hidden><h3>Times:</h3><button type="button" class="x" aria-label="Close">×</button><dl><dt>Prep</dt><dd>${span(r.prep)}</dd><dt>Inactive Prep</dt><dd>--</dd><dt>Cook</dt><dd>${span(r.cook)}</dd><dt class="tot">Total:</dt><dd class="tot">${span(r.prep + r.cook)}</dd></dl></div>
<div class="tools"><h3>Recipe Tools:</h3><ul><li><svg width="16" height="15" viewBox="0 0 16 15"><path d="M1 3h5l1 2h6v8H1z" fill="#fbc63e" stroke="#a97908"/><path d="M12 7v7M8.500 10.500h7" stroke="#3e9a1c" stroke-width="2.500"/></svg>${link('data-tip="save"', 'Save Recipe')}</li></ul></div>
<div class="tip pop box2" data-tipbox="save" style="right:14px;top:76px" hidden></div>
<div class="txt ${s.size || ''}"><h2>Ingredients</h2><ul>${r.list.map(i => `<li>${i}</li>`).join('')}</ul><h2>Directions</h2><div class="d">${r.steps.map(p => `<p>${p}</p>`).join('')}</div></div>${next ? `<div class="nr"><h2>Next Recipe</h2><p>More recipes? Try these recommendations:</p><div><small>Similar Recipe</small><h3>${toR(next)}</h3></div>${next.pic ? img(next.pic) : ''}</div>` : ''}</div></div>${rs.length ? `<div class="revs" style="border-top:1px dotted #ccc"><h2>Comments &amp; Reviews</h2><ul>${rev(rs.slice(0, 2))}</ul>${rs.length > 2 ? `<p>${link(`data-r="${r.id}" data-tab="reviews"`, 'Read more Comments &amp; Reviews')} (${rs.length})</p>` : ''}</div>` : ''}`,
      reviews: () => `<div class="revs"><div class="rnote" role="alert"></div><div class="pod rf"><h3><button type="button" aria-expanded="true" data-rf>Review this recipe</button></h3><form method="dialog" data-review novalidate><p class="minor">All fields are required.</p><span class="lb">Rating:</span><div class="rate" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="false" tabindex="${i === 1 ? 0 : -1}" aria-label="${i} Star${i > 1 ? 's' : ''}"></button>`).join('')}</div><label for="rh">Headline:</label><input id="rh" class="tb" maxlength="60" autocomplete="off" spellcheck="false"><span class="minor">Ex. "The Moistest Chocolate Cake Ever"</span><label for="rc">Comments:</label><textarea id="rc" class="tb" autocomplete="off" spellcheck="false"></textarea><div class="row"><button class="btn">Post Review</button><span>or ${link('data-rcancel', 'Cancel')}</span></div></form></div>${rs.length ? `<p style="margin:0 0 16px">Showing 1 - ${rs.length} of ${rs.length}</p><ul>${rev(rs)}</ul>` : ''}</div>`,
      video: () => `<div class="frame"></div><div class="vb"><div>${about.replace('class="in"', '')}</div><div><div class="vlib"><h3>Food Network Video Library</h3><p>Find technique, recipe or show videos!</p><button type="button" class="btn" data-go="lib">Launch Video Library</button></div></div></div>`
    }
    return { title: r.title, player: tab === 'video' && k, html: `<div class="two"><div>${tab === 'recipe' ? `<div class="tool"><div class="fs" role="group" aria-label="Font Size">Font Size: ${[['sm', 'Small', 9], ['', 'Medium', 11], ['lg', 'Large', 13]].map(([c, l, z]) => `<button type="button" data-size="${c}" aria-label="${l}" aria-pressed="${(s.size || '') === c}" style="font-size:${z}px">A</button>`).join('')}</div></div>` : ''}${head}${bodies[tab]()}</div><aside class="side"><p class="ad">Advertisement</p>${popular()}<div class="pod"><h3 style="background:#d5c5da">What We’re Cooking</h3><div class="in"><ul class="fv">${['fish-tacos', 'corn-queso', 'tomato-frittata'].filter(i => i !== r.id).map(i => `<li>${link(`data-r="${i}" aria-label="${byId[i].title}"`, img(byId[i].pic))}<div>${toR(byId[i])}</div></li>`).join('')}</ul></div></div></aside></div>` }
  },
  section() {
    return { title: 'Recipes & Cooking', html: `<div class="two"><div class="sect"><h1 class="wide" tabindex="-1">Recipes &amp; Cooking</h1><div class="hero">${link('data-r="tomato-frittata" aria-label="Tomato and Red Pepper Frittata"', img('frittata'))}<div><h2>${toQ('italian', 'Italian Recipes')}</h2><p>We’re cooking the classics, like lasagna, pizza and this tomato frittata.</p><p>${toQ('italian', 'Browse Recipes')}</p>${lis(['lasagna', 'pizza', 'mushroom-pasta'].map(i => toR(byId[i])))}</div></div><h2>Top Recipes</h2><div class="tabrow" role="tablist" aria-label="Top Recipes">${TOP.map(([n], i) => `<button type="button" class="btn" role="tab" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${n}</button>`).join('')}</div><div class="tabbox"><ol class="ten" role="tabpanel">${ten(0)}</ol><form method="dialog" class="one"><label for="one">All Our Recipes, One Click Away:</label><div class="field"><input id="one" autocomplete="off" spellcheck="false"></div><button class="go" aria-label="Search">${LENS}</button></form></div></div><aside class="side"><p class="ad">Advertisement</p><div class="pod"><h3 style="background:#fbe8ab">Inside Recipes &amp; Cooking</h3><div class="in" style="background:#fff"><ul class="dots" style="columns:2">${['Halloween', 'French Toast', 'Pancakes', 'Omelets', 'Pasta', 'Chicken', 'Thanksgiving', 'Appetizers', 'Mexican', 'Shrimp', 'Chili', 'Tailgating', 'Apple Crisp', 'Caramel Apples'].map(x => `<li>${toQ(x)}</li>`).join('')}</ul></div></div>${popular()}</aside></div>` }
  },
  video(s) {
    const v = V[s.k], r = byId[v.r]
    return { title: v.t, player: s.k, html: `<div class="two"><div><h1 class="vt" tabindex="-1">${v.t}</h1><div class="frame"></div><div class="vb"><div><h3>All About…</h3>${dots(r.ing.concat('Omelet').slice(0, 4).map(t => toQ(t)))}</div><div class="rel"><p class="now">Now Playing</p><p><b>${v.t}</b> <small>(${len(v)})</small></p><p>${v.d}</p><h2 tabindex="-1">Related Video</h2>${dots(Object.keys(V).filter(k => k !== s.k).map(k => toV(k)))}</div></div></div><aside class="side"><p class="ad">Advertisement</p><div class="pod acco"><h3 class="dark">Similar Recipes</h3><div class="panel" style="height:auto;visibility:visible"><div class="pad" style="border:0">${lis([r, ...R.filter(x => x !== r && x.dish === 'Omelet')].slice(0, 5).map(x => toR(x)))}</div></div></div>${popular()}</aside></div>` }
  },
  lib(s) {
    return { title: 'Video', player: s.k || 'herb', html: `<div class="two"><div><h1 class="wide" tabindex="-1" style="padding:10px 14px 0">Video</h1><div class="frame"></div><div class="chan"><h2>Video Channels</h2><h3>The Egg Channel</h3><ul>${Object.keys(V).map(k => `<li${k === (s.k || 'herb') ? ' aria-current="true"' : ''}>${link(`data-lib="${k}" aria-label="${V[k].t}"`, img(V[k].pic))}${link(`data-lib="${k}"`, V[k].t)} (${len(V[k])})</li>`).join('')}</ul></div></div><aside class="side"><p class="ad">Advertisement</p>${quickMeals()}${popular()}</aside></div>` }
  }
}

const homeHTML = main.innerHTML, trail = [{ v: 'home', q: '' }], slug = t => words(t).join('-')
let hushed = false, player, signedIn = true, now = trail[0], here = 0
function address(s) {
  const r = byId[s.id]
  return 'http://www.foodnetwork.com/' + { home: () => '', results: () => `search/${encodeURIComponent(s.q || 'recipes').replace(/%20/g, '+')}/results.do`, recipe: () => s.tab === 'video' ? `${slug(r.title)}/video/index.html` : `recipes/${slug(r.title)}-recipe/${s.tab === 'reviews' ? 'reviews/' : ''}index.html`, section: () => 'recipes-and-cooking/index.html', video: () => `videos/${slug(V[s.k].t)}/index.html`, lib: () => 'video-library/index.html' }[s.v]()
}
const backB = q1('.nb'), nextB = q1('.nf')
function draw(s, keep, focus = true) {
  player?.stop(); player = null; shut(); now = s
  const out = s.v === 'home' ? { title: 'Food Network', html: homeHTML } : SCREENS[s.v](s)
  main.innerHTML = out.html
  if (s.v === 'home') wake()
  field.value = s.q ?? field.value
  q1('.addr').textContent = address(s); backB.setAttribute('aria-disabled', !here); nextB.setAttribute('aria-disabled', here === trail.length - 1); backB.tabIndex = here ? 0 : -1; nextB.tabIndex = here === trail.length - 1 ? -1 : 0
  if (out.player) player = makePlayer(q1('.frame', main), out.player)
  view.scrollTop = keep ? s.top || 0 : 0
  root.dispatchEvent(new Event('screen'))
  if (focus && !hushed) { say.textContent = out.title; (keep && s.at !== undefined && focusables()[s.at] || q1('h1[tabindex],h2[tabindex]', main) || field).focus({ preventScroll: true }) }
}
const focusables = () => all('a[tabindex],button,input,textarea', main)
function leave() { now.top = view.scrollTop; const i = focusables().indexOf($.activeElement); if (i >= 0) now.at = i }
function go(s) { leave(); s.q ??= field.value; trail.splice(++here, Infinity, s); draw(s) }
function again(change, sel) { leave(); const top = view.scrollTop; trail.splice(++here, Infinity, { ...now, ...change, at: undefined }); draw(trail[here], false, false); view.scrollTop = change.n ? 0 : top; if (hushed) return; const el = sel && q1(sel, main) || q1('h2[tabindex]', main); el?.focus({ preventScroll: true }); say.textContent = q1('.fnd', main)?.innerText.split('Sort by')[0] || '' }
function step(by) { const s = trail[here + by]; if (!s) return; leave(); here += by; draw(s, true) }
const back = () => step(-1)
const find = (q, more) => go({ v: 'results', q: q.trim(), n: 1, sort: SORT[0], pick: [], ...more })
function wake() { all(':is(a[data-q],a[data-r],a[data-v],a[data-go]):not([aria-hidden])', page).forEach(a => { a.tabIndex = 0; a.setAttribute('role', 'link') }) }

const MENUS = [
  [['Quick-Fix Meals:quick', 'Sandwich Central:sandwich', 'Chicken Breast', '5 Pork Chops:pork', 'One-Pot Meals:one-pot', 'Breakfast', 'Shrimp Recipes:shrimp', 'Easy Mexican:mexican'], ['30 Minute Meals', 'Cooking for Real'], ['Skillets and Fry Pans', 'Pasta Cookware', 'Food Network DVDs', 'Cutlery']],
  [['Heart Healthy', 'Low Fat', 'Healthy Breakfast', 'Fast Recipes:fast', 'Vegetarian', 'Vegetables'], ['Healthy Appetite'], ['Blenders', 'Indoor Grills', 'Steamer Inserts', 'Food Processors']],
  [['Halloween', 'Dinner Parties:dinner party', 'Tapas Night:tapas', 'Tailgating', 'Appetizers:appetizer', 'Caramel Apples', 'Thanksgiving'], ['Food Network Specials'], ['Bakeware', 'Serveware', 'Barware', 'Gift Ideas']],
  [['5 Fall Dinners:fall dinner', 'Fall Entertaining:fall', 'Pumpkins', 'Apples', 'Pears', 'Squash'], ['The Cooking Loft'], ['New Items', 'Food Processors', 'Fruit and Vegetable Tools', 'Cutlery']],
  [['Eggs', 'Chicken', 'Pasta', 'Cake', 'Chili', 'Tacos'], ['30 Minute Meals', 'Good Eats', 'Barefoot Contessa', 'Everyday Italian'], ['Food Network DVDs', 'Cookbooks', 'Cookware', 'Shop by Host']],
  [['Pizza', 'Lasagna', 'Appetizers:appetizer', 'Dessert', 'Soup', 'Salad'], ['Good Eats', 'Secrets of a Restaurant Chef'], ['Shop by Host', 'As Seen on Food Network', 'Food Network DVDs', 'Shop by Show']],
  [['Tailgating', 'Burgers:burger', 'Chili', 'Quesadillas', 'Fajitas', 'Corn'], [], []]
]
const navs = all('nav button'), dropAt = q1('.dropat')
let drop, dropTimer
function openMenu(b, focus) {
  clearTimeout(dropTimer)
  if (drop?.b !== b) {
    shut()
    const [inside, shows, products] = MENUS[navs.indexOf(b)], name = b.textContent
    const d = document.createElement('div'); d.className = 'drop pop'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', name)
    d.innerHTML = `<h3>Inside ${esc(name)}<button type="button" class="x" aria-label="Close">×</button></h3><ul>${inside.map(x => { const [t, q = t] = x.split(':'); return `<li>${toQ(q, t)}</li>` }).join('')}</ul><p class="cta">More in: ${toQ({ 'In Season Now': 'fall', 'Recipes on TV': 'dinner', 'Chef Recipes': 'main dish' }[name] || name, name)}${link('data-go="section"', 'Recipes &amp; Cooking')}</p>${shows.length ? `<h3>Shows</h3><ul class="sc">${shows.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}${products.length ? `<h3>Products</h3><ul>${products.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}`
    dropAt.append(d); d.style.top = '-5px'
    const z = d.getBoundingClientRect().width / d.offsetWidth || 1, w = dropAt.getBoundingClientRect()
    d.style.left = Math.min((b.getBoundingClientRect().left - w.left) / z + 6, w.width / z - 334) + 'px'
    b.setAttribute('aria-expanded', true); drop = { b, d }
  }
  if (focus) q1('a', drop.d).focus({ preventScroll: true })
}
function closeMenu(focus) { if (!drop) return; const { b, d } = drop; drop = null; d.remove(); b.setAttribute('aria-expanded', false); if (focus) b.focus({ preventScroll: true }) }
for (const b of navs) {
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(dropTimer); dropTimer = setTimeout(openMenu, drop ? 60 : 120, b) } })
  b.addEventListener('click', e => { if (!e.detail && drop?.b !== b) openMenu(b, true); else if (e.pointerType !== 'mouse' && drop?.b === b) closeMenu(); else openMenu(b) })
}
q1('.top').addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && drop && !e.target.closest('.drop,nav button')) { clearTimeout(dropTimer); dropTimer = setTimeout(closeMenu, 220) } else if (e.target.closest('.drop')) clearTimeout(dropTimer) })
q1('.top').addEventListener('pointerleave', () => { clearTimeout(dropTimer); if (drop && !drop.d.contains($.activeElement)) dropTimer = setTimeout(closeMenu, 220) })

function toggleDD(box, open, focus) {
  const b = q1('button', box), ul = q1('ul', box)
  if (open) { all('.dd').forEach(d => d !== box && toggleDD(d, false)); tip(); suggest(false) }
  if (ul.hidden === !open) return
  ul.hidden = !open; b.setAttribute('aria-expanded', open)
  if (open) at(box, q1('[aria-selected=true]', ul) || ul.firstElementChild); else if (focus) b.focus({ preventScroll: true })
}
function at(box, li) { all('li', box).forEach(x => x.classList.toggle('at', x === li)); li?.focus({ preventScroll: true }) }
function choose(li) {
  const box = li.closest('.dd'), b = q1('button', box), v = li.textContent, name = box.dataset.dd
  all('li', box).forEach(x => x.setAttribute('aria-selected', x === li))
  toggleDD(box, false, true)
  if (name === 'me') return me(v)
  b.textContent = v; b.setAttribute('aria-label', `${q1('ul', box).ariaLabel}: ${v}`)
  if (name === 'sort') again({ sort: v, n: 1 }, '[data-dd=sort] button')
  if (name === 'folder') { const f = q1('#nf'); if (f) f.value = '' }
  if (name.startsWith('qm')) {
    qm[+name[2]] = v; if (name === 'qm0') qm[1] = MEALS[v][0]
    q1('.qmbox', main).outerHTML = quick(); q1(`[data-dd=${name}] button`, main).focus({ preventScroll: true })
  }
}

let folders = ['All My Recipes'], quiet = false
function drawMe() {
  q1('.mine').innerHTML = signedIn ? `<span>weekendcook</span>${dd('me', ['My Profile', 'My Recipe Box', 'My Reviews', 'My Settings', 'Sign Out'], '', 'weekendcook').replace('aria-label="weekendcook: "', 'aria-label="weekendcook"')}<br> <a>My Recipe Box</a>` : `<a>My Recipe Box</a><i class="sep"></i>${link('data-signin', 'Sign In')}<i class="sep"></i><a>Register</a>`
}
function me(v) { if (v === 'Sign Out') { signedIn = false; drawMe(); tip(); q1('[data-signin]').focus({ preventScroll: true }) } }
const saveBox = () => signedIn
  ? `<button type="button" class="x" aria-label="Close">×</button><h3>Add To My Recipe Box</h3><form method="dialog" data-save><fieldset><label>Add To</label>${dd('folder', folders, folders[0], 'Select Folder')}</fieldset><fieldset><label for="nf">Or Create New Folder</label><input id="nf" class="tb" maxlength="20" autocomplete="off" spellcheck="false"><p class="minor">Please limit to 20 characters</p></fieldset><div class="row"><button class="btn">Add</button><span>Or ${link('data-close', 'Do Not Add')}</span></div></form>`
  : `<button type="button" class="x" aria-label="Close">×</button><h3>Add To My Recipe Box</h3><p style="margin-bottom:10px"><b>Please sign in to add this recipe to your Recipe Box.</b></p><div class="row"><button type="button" class="btn" data-signin>Sign In</button><span>or <a>Create your Recipe Box</a></span></div>`
let tipBy
function tip(name, by) {
  all('[data-tipbox]', main).forEach(t => { t.hidden = true }); all('[data-tip][aria-expanded]', main).forEach(b => b.setAttribute('aria-expanded', false))
  if (!name) { tipBy = null; return }
  const t = q1(`[data-tipbox=${name}]`, main); if (name === 'save') t.innerHTML = saveBox()
  t.hidden = false; fade(t); tipBy = by; if (by.hasAttribute('aria-expanded')) by.setAttribute('aria-expanded', true)
  t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', q1('h3', t).textContent)
  const low = t.getBoundingClientRect().bottom + 12 - view.getBoundingClientRect().bottom; if (low > 0) view.scrollBy({ top: low, behavior: still() ? 'auto' : 'smooth' })
  q1('.x', t).focus({ preventScroll: true })
}
function closeTip() { const b = tipBy; tip(); b?.isConnected && b.focus({ preventScroll: true }) }
function save(form) {
  const t = form.closest('.tip'), made = q1('#nf', form).value.trim(), folder = made || q1('.dd>button', form).textContent
  if (q1('.spin', t)) return
  if (made && !folders.includes(made)) folders.push(made)
  q1('.btn', form).setAttribute('aria-disabled', true); all('fieldset', form).forEach(f => { f.hidden = true })
  form.insertAdjacentHTML('afterbegin', '<p style="text-align:center">Adding Recipe</p><div class="spin"></div>'); say.textContent = 'Adding Recipe'
  setTimeout(() => {
    if (!t.isConnected) return
    if (quiet) return t.hidden || closeTip()
    form.outerHTML = `<p><b>Success</b></p><p style="margin:4px 0 8px">This recipe was added to your ${esc(folder)} folder.</p><p class="minor" style="margin-bottom:10px"><label style="font-weight:400"><input type="checkbox" data-quiet> Do not show this message again</label></p><button type="button" class="btn" data-close style="margin:auto">Close</button>`
    say.textContent = `Success. This recipe was added to your ${folder} folder.`; if (!t.hidden) q1('.btn', t).focus({ preventScroll: true })
  }, still() ? 0 : 900)
}

let sug
function suggest(on = true) {
  sug?.remove(); sug = null; field.setAttribute('aria-expanded', false); field.removeAttribute('aria-activedescendant')
  const v = field.value.trim().toLowerCase(); if (!on || v.length < 3) return
  const pool = [...new Set([...R.flatMap(r => [r.dish, r.cuisine, ...r.ing]), ...R.map(r => r.title)])]
  const hits = pool.filter(t => t.toLowerCase().split(/\s+/).some((_, i, a) => a.slice(i).join(' ').startsWith(v))).slice(0, 8)
  if (!hits.length) return
  sug = document.createElement('ul'); sug.className = 'sug pop'; sug.id = 'sug'; sug.setAttribute('role', 'listbox'); sug.setAttribute('aria-label', 'Search')
  sug.innerHTML = hits.map((h, i) => `<li role="option" id="s${i}">${h}</li>`).join(''); q1('.find form').append(sug); field.setAttribute('aria-expanded', true)
}
field.addEventListener('input', () => suggest())
field.addEventListener('focus', () => field.select())
field.addEventListener('blur', () => setTimeout(suggest, 150, false))
field.addEventListener('keydown', e => {
  if (!sug || !/^Arrow(Up|Down)$/.test(e.key)) return
  e.preventDefault(); const l = [...sug.children], i = l.findIndex(x => x.classList.contains('at')), n = (i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + l.length) % l.length
  l.forEach((x, j) => x.classList.toggle('at', j === n)); field.setAttribute('aria-activedescendant', l[n].id); field.value = l[n].textContent
})
function shut() { closeMenu(); all('.dd').forEach(d => toggleDD(d, false)); suggest(false); tip() }

const TABS = [['Top Appetizers', 'tomato-avocado-soup', ['squash-soup', 'garlic-shrimp'], 'appetizer', 'All Appetizer Recipes'], ['Featured Quick Chicken Recipes', 'penne', ['lemon-chicken', 'quesadillas', 'roast-chicken'], 'chicken', 'All Quick-Fix Meals'], ['Top Soup & Salad Recipes', 'squash-soup', ['tomato-avocado-soup', 'chopped-salad', 'corn-queso'], 'soup salad', 'More Restaurant Soups & Salads'], ['Top Family Recipes', 'burger', ['lasagna', 'meatloaf', 'mac-cheese'], 'family', 'More Family-Night Favorites']]
function cooking(b) {
  const tabs = all('.tabrow button', main), list = q1('.ten', main)
  if (list) { tabs.forEach(x => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1 }); list.innerHTML = ten(tabs.indexOf(b)); return }
  const [h, id, more, q, last] = TABS[tabs.indexOf(b)], r = byId[id]
  tabs.forEach(x => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1 })
  q1('.lead', main).innerHTML = `${img(r.pic)}<div><h3>${toR(r)}</h3><p>${r.by}</p></div><div><h4>${esc(h)}:</h4>${dots(more.map(i => toR(byId[i])))}<p class="more">${toQ(q, last)}</p></div>`
}

let rated = 0
function rate(n) { rated = n; all('.rate button', main).forEach((b, i) => { b.classList.toggle('f', i < n); b.setAttribute('aria-checked', i + 1 === n); b.tabIndex = i + 1 === (n || 1) ? 0 : -1 }) }
function post(form) {
  const miss = [['Rating', rated], ['Headline', q1('#rh', form).value.trim()], ['Comments', q1('#rc', form).value.trim()]].filter(x => !x[1]).map(x => x[0]), note = q1('.rnote', main)
  if (!signedIn) note.innerHTML = '<div class="note"><b>You must be signed in to review this recipe.</b></div>'
  else if (miss.length) note.innerHTML = `<div class="note"><b>Whoops, we noticed something…</b><p>All fields are required.</p>${dots(miss)}</div>`
  else { note.innerHTML = '<div class="note"><b>Thanks for reviewing this recipe!</b><p>It may take several minutes for your review to appear on this page.</p></div>'; form.reset(); rate(0); toggleReview(false) }
  view.scrollTop = 0
  if (miss.length && signedIn) (miss[0] === 'Rating' ? q1('.rate button', form) : q1(miss[0] === 'Headline' ? '#rh' : '#rc', form)).focus({ preventScroll: true }); else q1('[data-rf]', main).focus({ preventScroll: true })
}
function toggleReview(open) { const b = q1('[data-rf]', main); b.setAttribute('aria-expanded', open); q1('form[data-review]', main).hidden = !open }

$.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target
  if ('save' in f.dataset) return save(f)
  if ('review' in f.dataset) return post(f)
  const v = q1('input', f).value; if (v.trim()) find(v); else q1('input', f).focus({ preventScroll: true })
})
$.addEventListener('click', e => {
  const t = e.target, on = s => t.closest(s); let el
  if (on('.nb')) return step(-1)
  if (on('.nf')) return step(1)
  if ((el = on('.sug li'))) { field.value = el.textContent; return find(field.value) }
  if ((el = on('.dd li'))) return choose(el)
  if ((el = on('.dd>button'))) return toggleDD(el.parentNode, q1('ul', el.parentNode).hidden)
  all('.dd').forEach(d => toggleDD(d, false))
  if (on('.pl')) return
  if (on('.drop .x')) return closeMenu(true)
  if (drop && !on('.drop,nav')) closeMenu()
  if (on('.tip .x,[data-close]')) return closeTip()
  if ((el = on('[data-tip]'))) return tipBy === el ? closeTip() : tip(el.dataset.tip, el)
  if (on('[data-signin]')) { signedIn = true; drawMe(); if (tipBy) tip('save', tipBy); else q1('.mine button').focus({ preventScroll: true }); return }
  if (tipBy && !on('.tip')) tip()
  if ((el = on('.tabrow button'))) return cooking(el)
  if ((el = on('.acco>button'))) return fold(el)
  if ((el = on('[data-find]'))) return find(`${qm[0]} ${qm[1]}`, { time: parseInt(qm[2]) })
  if ((el = on('[data-size]'))) { now.size = el.dataset.size; q1('.txt', main).className = 'txt ' + now.size; return all('[data-size]', main).forEach(b => b.setAttribute('aria-pressed', b === el)) }
  if ((el = on('.rate button'))) return rate(all('.rate button', main).indexOf(el) + 1)
  if ((el = on('[data-rf]'))) return toggleReview(el.ariaExpanded !== 'true')
  if (on('[data-rcancel]')) { q1('form[data-review]', main).reset(); rate(0); q1('.rnote', main).textContent = ''; toggleReview(false); return q1('[data-rf]', main).focus({ preventScroll: true }) }
  if ((el = on('[data-pick]'))) { const [f, v] = el.dataset.pick.split('|'); return again({ pick: [...now.pick, [+f, v]], n: 1 }) }
  if ((el = on('[data-drop]'))) return again({ pick: now.pick.filter((_, i) => i !== +el.dataset.drop), n: 1 })
  if ((el = on('[data-n]'))) return again({ n: +el.dataset.n })
  if ((el = on('[data-lib]'))) return go({ v: 'lib', k: el.dataset.lib })
  if ((el = on('[data-r]'))) return go({ v: 'recipe', id: el.dataset.r, tab: el.dataset.tab })
  if ((el = on('[data-v]'))) return go({ v: 'video', k: el.dataset.v })
  if ((el = on('[data-q]'))) return find(el.dataset.q)
  if ((el = on('[data-go]'))) return go({ v: el.dataset.go, ...(el.dataset.go === 'home' && { q: '' }) })
})
$.addEventListener('change', e => { if ('quiet' in e.target.dataset) quiet = e.target.checked })
$.addEventListener('pointerover', e => { const b = e.target.closest('.rate button'); all('.rate button', main).forEach((x, i, a) => x.classList.toggle('h', !!b && e.pointerType === 'mouse' && i <= a.indexOf(b))) })
function fold(b) {
  const box = b.parentNode, open = b.ariaExpanded === 'true'
  for (const x of all('button[aria-expanded]:not(.panel *)', box)) {
    const p = x.nextElementSibling, to = x === b && !open; if ((x.ariaExpanded === 'true') === to) continue
    const h0 = p.offsetHeight; x.setAttribute('aria-expanded', to); const h1 = p.offsetHeight
    if (!still()) p.animate([{ height: h0 + 'px', visibility: 'visible' }, { height: h1 + 'px', visibility: 'visible' }], { duration: 300, easing: 'ease' })
  }
}
$.addEventListener('keydown', e => {
  const t = e.target, li = t.closest('.dd li'), typing = t.matches('input:not([type=checkbox]),textarea')
  if (li) {
    const l = all('li', li.parentNode), i = l.indexOf(li), n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key]
    if (n !== undefined) { e.preventDefault(); at(li.closest('.dd'), l[Math.min(Math.max(n, 0), l.length - 1)]) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(li) }
    else if (e.key === 'Tab') toggleDD(li.closest('.dd'), false, true)
    else if (e.key.length === 1) { const m = l.find(x => x.textContent.toLowerCase().startsWith(e.key.toLowerCase())); if (m) at(li.closest('.dd'), m) }
  } else if (t.matches('.dd>button') && /^Arrow(Down|Up)$/.test(e.key)) { e.preventDefault(); toggleDD(t.parentNode, true) }
  else if (t.matches('nav button') && /^Arrow(Left|Right|Down)$/.test(e.key)) { e.preventDefault(); if (e.key === 'ArrowDown') openMenu(t, true); else navs[(navs.indexOf(t) + (e.key === 'ArrowRight' ? 1 : 6)) % 7].focus({ preventScroll: true }) }
  else if (t.matches('.drop a') && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); const l = all('a', drop.d), i = l.indexOf(t) + (e.key === 'ArrowDown' ? 1 : -1); (i < 0 ? drop.b : l[Math.min(i, l.length - 1)]).focus({ preventScroll: true }) }
  else if (t.matches('[role=tab],[role=radio]') && /^Arrow/.test(e.key)) { e.preventDefault(); const l = all(`[role=${t.getAttribute('role')}]`, t.parentNode), n = l[(l.indexOf(t) + (/Right|Down/.test(e.key) ? 1 : -1) + l.length) % l.length]; n.focus({ preventScroll: true }); n.click() }
  else if (t.matches('a[role=link]') && e.key === 'Enter') { e.preventDefault(); t.click() }
  if (e.key === 'Escape') {
    const d = all('.dd').find(d => !q1('ul', d).hidden)
    if (d) toggleDD(d, false, true); else if (sug) suggest(false); else if (tipBy) closeTip(); else if (drop) closeMenu(true); else if (player?.escape()); else return
    e.preventDefault(); e.stopPropagation()
  }
  if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); step(1) }
  if (e.altKey && e.key === 'ArrowLeft' || e.key === 'Backspace' && !typing) { e.preventDefault(); back() }
  if (/^(Arrow|Page|Home|End| )/.test(e.key)) e.stopPropagation()
})
$.addEventListener('mouseup', e => { if (e.button === 3 || e.button === 4) { e.preventDefault(); step(e.button === 3 ? -1 : 1) } })
$.addEventListener('focusout', e => { if (drop && e.relatedTarget && drop.d.contains(e.target) && !drop.d.contains(e.relatedTarget)) closeMenu() })
const icon = (d, box = '0 0 15 23') => `<svg viewBox="${box}" aria-hidden="true">${d}</svg>`
const tri = '<path d="M0 1Q0 0 1 0l11 5v2L1 12q-1 0-1-1z" fill="currentColor"/>', horn = '<path d="M2 3.500v4H0v-4zM3 7.500v-4L7 0v10.500z" fill="currentColor"/>'
const I = {
  play: icon(`<g transform="translate(2 6)"><path d="M12 6 1 11.200Q0 11.200 0 10v1q0 1 1 1l11-5z" fill="#fff" transform="translate(0 1)"/>${tri}</g>`),
  pause: icon('<path d="M3 17h4v1H3zm6 0h4v1H9z" fill="#fff"/><path d="M3 7h4v10H3zm6 0h4v10H9z" fill="currentColor"/>'),
  mute: icon(`<g transform="translate(2 7)">${horn}<path d="M8.400 2.800q1.600 2.700 0 5.400M10.300 1.500q2.600 4 0 8" fill="none" stroke="currentColor" stroke-width=".9"/></g>`),
  unmute: icon(`<g transform="translate(2 7)">${horn}<path d="M10.800 0v2.100L2 11.300V9.200z" fill="currentColor"/></g>`),
  full: icon('<path d="M0 5h14.100v14H0z" fill="#d3d3d3"/><path d="M0 19h14.100v1H0z" fill="#fff"/><path d="m9.500 11-1.400-1.500L10.300 7.300 8.100 5H14v6l-2.300-2.300zM6 14.600l-2.300 2.100L6 19H0v-6l2.300 2.400L4.500 13H6z" fill="currentColor"/>'),
  exit: icon('<circle cx="8" cy="13" r="6" fill="#fff"/><circle cx="8" cy="12" r="6" fill="#d2d2d2"/><path d="m4.200 9.400 1.300-1.300 6.700 6.700-1.300 1.300zM11 8l1.300 1.400-6.900 6.900L4 15z" fill="currentColor"/>'),
  doc: icon('<path d="M0 0h13l5 6v17H0z" fill="#fff"/><path d="M13 0v6h5z" fill="#222"/><path d="M2 4h9v6H2z" fill="#888"/><path d="M2 13h14v1.500H2zm0 3h14v1.500H2zm0 3h14v1.500H2z" fill="#888"/>', '0 0 18 23').replace('<svg', '<svg width="18" height="23"')
}
const grad = c => c.replace(/currentColor/g, 'url(#fng)')
const row = { play: grad(tri), mail: '<path d="M0 1h13v9H0z" fill="#eee"/><path d="m0 1 6.500 5L13 1M0 10l4.500-5M13 10 8.500 5" fill="none" stroke="#555"/>', menu: '<path d="M0 0h12v13H0z" fill="#eee"/><path d="M0 0h12v3H0z" fill="#777"/><path d="M2 5h8M2 7h8M2 9h8M2 11h5" stroke="#888"/>', next: grad(tri) + '<path d="M13 0h3v12h-3z" fill="url(#fng)"/>' }
const films = {}
async function film() {
  if (films.url) return films.url
  const url = document.createElement('video').canPlayType('video/webm;codecs="vp9,opus"') ? new URL('./omelet.webm', import.meta.url).href : new URL('./omelet.mp4', import.meta.url).href
  try { films.url = URL.createObjectURL(await (await fetch(url)).blob()) } catch { films.url = url }
  return films.url
}
const spot = {}, sound = { v: .8, muted: false }

function makePlayer(frame, key) {
  const v = V[key], dur = v.b - v.a, recipe = byId[v.r]
  const b = (act, label, html, cls = 'i') => `<button type="button" class="${cls}" data-p="${act}" aria-label="${label}">${html}</button>`
  frame.innerHTML = `<div class="pl" role="group" aria-label="Video: ${v.t}"><svg width="0" height="0" style="position:absolute"><linearGradient id="fng" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#bbb"/></linearGradient></svg>
<div class="scr"><video playsinline preload="none" tabindex="-1"></video>${img(v.pic).replace('<img', '<img class="poster"')}
<p class="ttl"><b>Now Playing: </b>${v.t}</p><button type="button" class="gr" data-p="recipe" aria-label="GET Recipe: ${recipe.title}" hidden><span>GET Recipe</span>${I.doc}</button>
<button type="button" class="ctp mid blk" data-p="start">${icon(row.play, '0 0 12 12').replace('<svg', '<svg width="12" height="12"')}CLICK TO PLAY</button>
<div class="ctp mid blk wait" hidden><i class="ld"></i><span>LOADING...</span></div>
<div class="pm mid blk" hidden>${[['play', 'RESUME PLAYING', 'play'], ['email', 'E-MAIL VIDEO', 'mail'], ['menu', 'OPEN MENU', 'menu'], ['more', 'MORE VIDEOS', 'next']].map(([a, t, i]) => `<button type="button" data-p="${a}">${icon(row[i], '0 0 16 13')}<span>${t}</span></button>`).join('')}</div>
<div class="mo" role="dialog" aria-label="Menu" hidden></div></div>
<div class="vclip"><div class="vbar" role="slider" aria-label="Volume" aria-valuemin="0" aria-valuemax="100"><b></b></div></div>
<div class="bar">${b('toggle', 'Play', I.play)}<i></i><div class="trk" role="slider" tabindex="0" aria-label="Timeline" aria-valuemin="0" aria-valuemax="${Math.round(dur)}"><span class="h"></span><span class="o" hidden></span><span class="t" hidden></span></div>${b('time', 'Time remaining', '', 'time')}<i></i>${b('full', 'Full screen', I.full)}<i></i>${b('mute', 'Mute', I.mute)}<i></i>${b('menu', 'Menu', 'MENU', 'menu')}</div></div>`
  const el = q1('.pl', frame), vid = q1('video', el), $p = s => q1(s, el), btn = a => $p(`.bar [data-p=${a}]`)
  const trk = $p('.trk'), tipT = $p('.trk .t'), dot = $p('.trk .o'), menu = $p('.mo'), pm = $p('.pm'), clip = $p('.vclip'), vbar = $p('.vbar'), wait = $p('.wait'), related = $p('.gr'), ttl = $p('.ttl')
  let live = true, begun = false, ended = false, left = true, drag = false, tab = 'related', titled = false, raf, volT, pos = spot[key] || 0
  const later = [], after = (ms, f) => later.push(setTimeout(() => live && f(), ms))
  const t = () => begun ? Math.min(Math.max(vid.currentTime - v.a, 0), dur) : pos
  const isFull = () => $.fullscreenElement === el || el.classList.contains('full')

  function paint() {
    const s = drag !== false ? drag * dur : t()
    trk.style.setProperty('--_played', dur ? s / dur : 0); trk.setAttribute('aria-valuenow', Math.round(s)); trk.setAttribute('aria-valuetext', `${mmss(s)} of ${mmss(Math.round(dur))}`)
    btn('time').textContent = left ? (Math.floor(dur - s) > 0 ? '-' + mmss(dur - s) : '00:00') : mmss(s)
  }
  function tick() { if (!live) return; paint(); if (begun && !vid.paused && vid.currentTime >= v.b) end(); raf = vid.paused ? 0 : requestAnimationFrame(tick) }
  function icons() {
    const on = begun && !vid.paused
    btn('toggle').innerHTML = on ? I.pause : I.play; btn('toggle').ariaLabel = on ? 'Pause' : 'Play'
    btn('mute').innerHTML = vid.muted || !vid.volume ? I.unmute : I.mute; btn('mute').ariaLabel = vid.muted ? 'Unmute' : 'Mute'
    vbar.style.setProperty('--_volume', vid.muted ? 0 : vid.volume); vbar.setAttribute('aria-valuenow', Math.round((vid.muted ? 0 : vid.volume) * 100))
    const f = isFull(); btn('full').innerHTML = f ? I.exit : I.full; btn('full').ariaLabel = f ? 'Exit full screen' : 'Full screen'; btn('menu').setAttribute('aria-disabled', f)
  }
  const busy = (on, text = 'BUFFERING...') => { wait.hidden = !on; q1('span', wait).textContent = text }
  let ready = false, wanted = false
  async function load() {
    const url = await film(); if (!live) return
    vid.addEventListener('loadeddata', () => { ready = true; if (wanted && live) roll() }, { once: true })
    vid.preload = 'auto'; vid.src = url; vid.load()
  }
  function roll() { vid.currentTime = v.a + pos; begun = true; play() }
  function start() {
    $p('[data-p=start]').hidden = true; wanted = true; if (hushed) { vid.muted = true; icons() } else btn('toggle').focus({ preventScroll: true })
    if (ready) roll(); else busy(true, 'LOADING...')
  }
  function play() {
    if (!begun) return start()
    if (ended) { ended = false; vid.currentTime = v.a }
    pm.hidden = true; closeOverlay(); vid.play().catch(e => { if (live && e.name === 'NotAllowedError') { busy(false); pauseMenu() } })
  }
  function pauseMenu(focus) {
    q1('span', pm).textContent = ended ? 'PLAY AGAIN' : 'RESUME PLAYING'
    all('[data-p=email],[data-p=menu]', pm).forEach(x => x.setAttribute('aria-disabled', isFull()))
    pm.hidden = !menu.hidden; if (focus && !pm.hidden) q1('button', pm).focus({ preventScroll: true })
  }
  function pause() { vid.pause(); pauseMenu() }
  function end() { ended = true; vid.pause(); paint(); pauseMenu(pm.contains($.activeElement)); say.textContent = 'Play again, e-mail video, open menu or more videos' }
  function seek(f) {
    pos = Math.min(Math.max(f, 0), 1) * dur; pm.hidden = true
    if (begun) { ended = false; vid.currentTime = v.a + Math.min(pos, dur - .05) }
    paint()
  }
  vid.addEventListener('playing', () => {
    busy(false); q1('.poster', el).hidden = true; icons(); if (!raf) raf = requestAnimationFrame(tick)
    if (!titled) {
      titled = true; after(2000, () => { ttl.classList.add('s'); after(3700, () => ttl.classList.remove('s')) })
      after(2000, () => { related.hidden = false; requestAnimationFrame(() => related.classList.add('s')); after(4500, () => related.classList.remove('s')) })
    }
  })
  vid.addEventListener('pause', icons); vid.addEventListener('volumechange', icons); vid.addEventListener('seeked', paint)
  vid.addEventListener('waiting', () => busy(true)); vid.addEventListener('ended', () => { if (!ended) end() })
  vid.addEventListener('seeked', () => { if (vid.readyState > 2) busy(false) }); vid.addEventListener('canplay', () => begun && busy(false))

  const share = address({ v: 'video', k: key }), sizes = [[320, 263], [400, 323], [576, 455]]
  let size = 1
  const code = () => `<object width="${sizes[size][0]}" height="${sizes[size][1]}"><embed src="${share}" width="${sizes[size][0]}" height="${sizes[size][1]}"></embed></object>`
  const mail = { to: '', name: '', text: '' }
  const panes = {
    related: () => `<div class="r g"><button type="button" data-p="recipe">${I.doc}<span>GET Recipe</span></button></div>`,
    email: () => `<div class="r"><label for="mto">Send to:</label><input id="mto" class="long" inputmode="email" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(mail.to)}"></div><div class="r"><label for="mfr">From:</label><input id="mfr" class="long" autocomplete="off" spellcheck="false" placeholder="Enter Your Name" value="${esc(mail.name)}"></div><div class="r"><button type="button" class="tbn" data-p="send">SEND</button> <span>or</span> <button type="button" class="lk" data-p="write">Write a Message</button></div>`,
    write: () => `<textarea id="mtx" autocomplete="off" spellcheck="false" aria-label="Message" placeholder="Write your message here">${esc(mail.text)}</textarea><div class="r"><button type="button" class="tbn" data-p="send">SEND</button> <span>or</span> <button type="button" class="lk" data-p="edit">Edit Recipients</button></div>`,
    link: () => `<div class="r"><label for="mln" style="width:auto">Link to Video:</label></div><div class="r"><input id="mln" class="long" readonly value="${share}"><button type="button" class="tbn" data-p="copy">COPY</button></div>`,
    embed: () => `<div class="r sz" role="radiogroup" aria-label="Size">${sizes.map((s, i) => `<button type="button" role="radio" aria-checked="${i === size}" tabindex="${i === size ? 0 : -1}" data-size2="${i}">${s.join('x')}</button>`).join('')}</div><div class="r"><input id="mem" class="long" readonly aria-label="Embed" value="${esc(code())}"><button type="button" class="tbn" data-p="copy">COPY</button></div>`
  }
  const names = { related: 'RELATED', email: 'E-MAIL', link: 'GET LINK', embed: 'EMBED' }
  function openMenuAt(which) {
    if (isFull()) return
    if (which) tab = which
    if (begun && !vid.paused) vid.pause()
    pm.hidden = true; $p('[data-p=start]').hidden = true
    menu.innerHTML = `<button type="button" class="x" data-p="close" aria-label="Close">×</button><button type="button" class="th" data-p="play" aria-label="Play">${img(v.pic)}${icon(`<circle cx="26" cy="26" r="26" fill="#1a1a1a"/><path d="M16 12l26 14-26 14z" fill="url(#fng)"/>`, '0 0 52 52').replace('<svg', '<svg width="52" height="52"')}</button><h4>${v.t} <span>(${len(v)})</span></h4><p class="ds">${v.d}</p><div class="mt" role="tablist">${Object.entries(names).map(([k, n]) => `<button type="button" role="tab" data-mt="${k}">${n}</button>`).join('')}</div><div class="mc" role="tabpanel"></div>`
    menu.hidden = false; btn('menu').ariaLabel = 'Close menu'; btn('menu').textContent = 'Close'; pick(tab); q1('[aria-selected=true]', menu).focus({ preventScroll: true })
  }
  function pick(k) { tab = k; all('[data-mt]', menu).forEach(x => { const on = x.dataset.mt === k; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1 }); q1('.mc', menu).innerHTML = panes[k]() }
  function closeOverlay() { if (menu.hidden) return; menu.hidden = true; btn('menu').textContent = 'MENU'; btn('menu').ariaLabel = 'Menu' }
  function closeMenuBack() { closeOverlay(); if (begun) pauseMenu(); else $p('[data-p=start]').hidden = false; btn('menu').focus({ preventScroll: true }) }
  const pane = (html, sel) => { q1('.mc', menu).innerHTML = html; q1(sel || 'input,textarea,button', q1('.mc', menu))?.focus({ preventScroll: true }) }
  function keepMail() { const g = i => q1(i, menu); if (g('#mto')) { mail.to = g('#mto').value; mail.name = g('#mfr').value } if (g('#mtx')) mail.text = g('#mtx').value }
  function wrong() {
    const list = mail.to.split(',').map(s => s.trim()).filter(Boolean), good = list.length && list.every(s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)), many = list.length > 1, name = mail.name.trim()
    return good && name ? '' : good ? 'Oops. We’ll need your name to send this video.' : `Oops. We’ll need ${many ? 'valid e-mails' : 'a valid e-mail'}${name ? '' : ' and your name'} to send this video.`
  }
  function check(then) {
    keepMail(); const w = wrong(); if (!w) return then()
    if (!q1('#mto', menu)) q1('.mc', menu).innerHTML = panes.email()
    const last = q1('.mc .r:last-child', menu); last.innerHTML = `<span role="alert">${w}</span>`
    const to = q1(w.includes('mail') && !w.includes('need your') ? '#mto' : '#mfr', menu); to.focus({ preventScroll: true })
    all('input', menu).forEach(i => i.addEventListener('input', () => { if (q1('[role=alert]', last)) last.innerHTML = '<button type="button" class="tbn" data-p="send">SEND</button> <span>or</span> <button type="button" class="lk" data-p="write">Write a Message</button>' }))
  }
  function send() {
    pane('<p style="font:14px var(--food-network-font-heading)" tabindex="-1">Sending E-mail</p><i class="ld" style="margin:0"></i>', 'p')
    setTimeout(() => { if (live && !menu.hidden && tab === 'email') pane('<h4 style="margin:0;padding:0;color:#fff;font-weight:700">Sorry!</h4><p role="alert">An error occurred. The e-mail could not be sent. Please try again later.</p>') }, still() ? 300 : 1600)
  }
  function more() { if (now.v === 'lib') { view.scrollBy({ top: q1('.chan', main).getBoundingClientRect().bottom - view.getBoundingClientRect().bottom, behavior: still() ? 'auto' : 'smooth' }); q1('.chan a', main).focus({ preventScroll: true }) } else go({ v: 'lib' }) }
  async function full() {
    if (isFull()) { if ($.fullscreenElement) await document.exitFullscreen(); else plain(false); return icons() }
    closeOverlay(); if (!begun) $p('[data-p=start]').hidden = false
    try { await el.requestFullscreen() } catch { plain(true) }
    icons()
  }
  function plain(on) { const keep = $.activeElement; if (on) { el.classList.add('full'); root.shadowRoot.append(el); el.style.setProperty('--food-network-font-heading', '"Trebuchet MS",sans-serif') } else { el.classList.remove('full'); frame.append(el) } keep?.focus({ preventScroll: true }) }
  const fsChange = () => { icons(); if (!pm.hidden) pauseMenu() }
  $.addEventListener('fullscreenchange', fsChange)

  const acts = {
    start, play, more, full, menu: () => menu.hidden ? openMenuAt() : closeMenuBack(), close: closeMenuBack,
    toggle: () => { if (begun && !vid.paused) pause(); else play() }, email: () => openMenuAt('email'),
    time: () => { left = !left; btn('time').ariaLabel = left ? 'Time remaining' : 'Time elapsed'; paint() },
    mute: () => { vid.muted = sound.muted = !vid.muted; if (!vid.muted && !vid.volume) vid.volume = sound.v = .5; icons() },
    recipe: async () => { if (isFull()) await full(); go({ v: 'recipe', id: v.r }) },
    send: () => check(send), write: () => check(() => pane(panes.write())), edit: () => { keepMail(); pane(panes.email()) },
    copy: async e => { const i = q1('input', e.closest('.r')); i.select(); try { await navigator.clipboard.writeText(i.value) } catch { document.execCommand('copy') } say.textContent = 'Copied' }
  }
  el.addEventListener('click', e => {
    const p = e.target.closest('[data-p]'), m = e.target.closest('[data-mt]'), s = e.target.closest('[data-size2]')
    if (m) { keepMail(); return pick(m.dataset.mt) }
    if (s) { size = +s.dataset.size2; q1('.mc', menu).innerHTML = panes.embed(); return q1('.sz [aria-checked=true]', menu).focus({ preventScroll: true }) }
    if (!p || p.ariaDisabled === 'true') return
    const inPm = pm.contains(p); acts[p.dataset.p](p); if (inPm && pm.hidden && menu.hidden && live) btn('toggle').focus({ preventScroll: true })
  })

  const frac = e => { const r = trk.getBoundingClientRect(), h = r.width * 6 / trk.offsetWidth; return Math.min(Math.max((e.clientX - r.left - h) / (r.width - 2 * h), 0), 1) }
  const hint = (f, on = true) => { dot.hidden = tipT.hidden = !on; dot.style.left = tipT.style.left = `calc(6px + ${f}*(100% - 12px))`; tipT.textContent = mmss(f * dur) }
  trk.addEventListener('pointermove', e => { const f = frac(e); hint(f); if (drag !== false) { drag = f; paint() } })
  trk.addEventListener('pointerleave', () => { if (drag === false) hint(0, false) })
  trk.addEventListener('pointerdown', e => { if (e.button) return; trk.setPointerCapture(e.pointerId); drag = frac(e); trk.classList.add('drag'); paint() })
  const drop1 = e => { if (drag === false) return; const f = drag; drag = false; trk.classList.remove('drag'); seek(f); if (e.pointerType !== 'mouse') hint(0, false) }
  trk.addEventListener('pointerup', drop1); trk.addEventListener('pointercancel', drop1)
  trk.addEventListener('blur', () => hint(0, false))

  const vol = (on, ms = 0) => { clearTimeout(volT); volT = setTimeout(() => clip.classList.toggle('s', on), still() ? 0 : ms) }
  const setVol = x => { sound.v = vid.volume = Math.min(Math.max(x, 0), 1); sound.muted = vid.muted = !vid.volume; icons() }
  btn('mute').addEventListener('pointerenter', e => e.pointerType === 'mouse' && vol(true, 500)); btn('mute').addEventListener('pointerleave', () => vol(false, 250))
  btn('mute').addEventListener('focus', () => { if (btn('mute').matches(':focus-visible')) vol(true) }); btn('mute').addEventListener('blur', () => vol(false, 100))
  clip.addEventListener('pointerenter', () => clearTimeout(volT)); clip.addEventListener('pointerleave', () => { if (!vbar.dragging) vol(false, 250) })
  const volAt = e => { const r = vbar.getBoundingClientRect(), k = r.height / 65; setVol(1 - (e.clientY - r.top - 14 * k) / (37 * k)) }
  vbar.addEventListener('pointerdown', e => { vbar.setPointerCapture(e.pointerId); vbar.dragging = true; volAt(e) }); vbar.addEventListener('pointermove', e => vbar.dragging && volAt(e))
  vbar.addEventListener('pointerup', () => { vbar.dragging = false; if (!vbar.matches(':hover')) vol(false, 250) })

  el.addEventListener('keydown', e => {
    const at = e.target, step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]
    if (at === trk && (step || e.key === 'Home' || e.key === 'End')) { e.preventDefault(); e.stopPropagation(); const f = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : (t() + step) / dur; seek(f); hint(pos / dur) }
    else if (at === btn('mute') && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); setVol((vid.muted ? 0 : vid.volume) + step / 10); vol(true); say.textContent = `Volume ${Math.round(vid.volume * 100)}` }
    else if (e.key === 'Enter' && at.matches('#mto,#mfr')) { e.preventDefault(); check(send) }
    else if (e.key === 'Escape' && el.classList.contains('full')) { e.preventDefault(); e.stopPropagation(); full() }
  })
  vid.volume = sound.v; vid.muted = sound.muted; icons(); paint(); load()
  return {
    pause() { if (begun && !vid.paused) pause() },
    escape() { if (menu.hidden) return false; closeMenuBack(); return true },
    stop() { spot[key] = ended ? 0 : t(); live = false; later.forEach(clearTimeout); clearTimeout(volT); vid.pause(); vid.removeAttribute('src'); $.removeEventListener('fullscreenchange', fsChange); if ($.fullscreenElement) document.exitFullscreen(); if (el.classList.contains('full')) el.remove() }
  }
}

q1('.scope').outerHTML = dd('scope', ['Entire Site', 'Recipes'], 'Entire Site', 'Search in', 'scope')
drawMe(); wake()
new IntersectionObserver(([e]) => { if (!e.isIntersecting) player?.pause() }).observe(root)

root.story = {
  words: 'Find a recipe',
  begin: '.find input',
  steps: [
    { name: 'Search', type: 'omelet', key: 'Enter', wait: 1500 },
    ...(root.offsetWidth < 700 ? [] : [{ name: 'Narrow it down', press: '[data-pick="2|French"]', wait: 1500 }]),
    { name: 'Open the recipe', press: '.body h3 [data-r], .body [data-r]', wait: 2400 },
    { name: 'Watch the video', press: ['button[data-tab=video]', '.ctp'], wait: 5000 },
  ],
  reset() {
    trail.splice(0, Infinity, { v: 'home', q: '' })
    here = 0
    draw(trail[0], false, false)
  },
  quiet(on) {
    hushed = on
    if (on) say.textContent = ''
  },
}

const screenOf = {
  home: () => 'home', section: () => 'recipes-and-cooking', lib: () => 'video-library', results: s => `search/${slug(s.q || 'recipes')}`,
  recipe: s => `recipes/${s.id}${s.tab && s.tab !== 'recipe' ? `/${s.tab}` : ''}`, video: s => `videos/${s.k}`,
}
root.screens = {
  id: 'watch',
  names: ['home', 'recipes-and-cooking', 'video-library', ...R.flatMap(r => [`recipes/${r.id}`, `recipes/${r.id}/reviews`, ...(Object.values(V).some(v => v.r === r.id) ? [`recipes/${r.id}/video`] : [])]), ...Object.keys(V).map(k => `videos/${k}`)],
  has: name => /^search\/[\w-]+$/.test(name),
  now: () => screenOf[now.v](now),
  show(name) {
    if (name === screenOf[now.v](now)) return
    const [kind, id, tab] = name.split('/'), was = hushed
    hushed = true
    if (kind === 'search') find(id.replaceAll('-', ' '))
    else go({ home: { v: 'home', q: '' }, 'recipes-and-cooking': { v: 'section' }, 'video-library': { v: 'lib' }, recipes: { v: 'recipe', id, tab }, videos: { v: 'video', k: id } }[kind])
    hushed = was
  },
}

export {};
