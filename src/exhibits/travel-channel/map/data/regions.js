export const regions = {
  Europe: {
    name: "Europe",
    top: ["Belfast", "Marbella", "Paris", "Athens", "Barcelona"],
    countries: {
      Austria: ["Graz", "Innsbruck", "Salzburg", "Vienna"],
      Belgium: ["Antwerp", "Brussels"],
      "Czech Republic": ["Prague"],
      Denmark: ["Copenhagen"],
      Estonia: ["Tallinn"],
      Finland: ["Helsinki", "Tampere"],
      France: ["Aix-en-Provence", "Bordeaux", "Cannes", "Lyon", "Marseille", "Montpellier", "Nice", "Paris", "Toulouse"],
      Germany: ["Berlin", "Bonn", "Cologne", "Dresden", "Dusseldorf", "Frankfurt", "Hamburg", "Hanover", "Heidelberg", "Leipzig", "Lubeck", "Munich", "Nuremberg"],
      Greece: ["Athens"],
      Hungary: ["Budapest"],
      Iceland: ["Reykjavík"],
      Ireland: ["Cork", "Dublin", "Galway", "Kilkenny", "Killarney", "Limerick"],
      Italy: ["Bologna", "Florence", "Genoa", "Milan", "Naples", "Palermo", "Parma", "Rimini", "Rome", "Siena", "Trieste", "Turin", "Venice", "Verona"],
      Latvia: ["Riga"],
      Norway: ["Oslo"],
      Poland: ["Krakow"],
      Portugal: ["Lisbon"],
      Spain: ["Barcelona", "Bilbao", "Gran Canaria", "Granada", "Ibiza", "Madrid", "Mallorca", "Marbella", "Salamanca", "San Sebastian", "Santander", "Seville", "Toledo", "Valencia", "Zaragoza"],
      Sweden: ["Gothenburg", "Stockholm"],
      Switzerland: ["Basel", "Geneva", "Lausanne", "Zurich"],
      "The Netherlands": ["Amsterdam"],
      Turkey: ["Istanbul"],
      "United Kingdom": ["Bath", "Belfast", "Birmingham", "Brighton", "Bristol", "Cambridge", "Cardiff", "Edinburgh", "Glasgow", "Highlands & Islands", "Leeds", "Liverpool", "London", "Manchester", "Newcastle upon Tyne", "Oxford", "Plymouth", "Sheffield", "Southampton", "Stratford-upon-Avon", "York"]
    },
    poll: {
      question: "Which city in the United Kingdom would you like to visit?",
      answers: ["London", "Liverpool", "Edinburgh", "Manchester", "Glasgow"]
    },
    guidebooks: ["Salzburg", "Prague", "Paris", "Berlin", "Munich", "Athens", "Rome", "Venice", "Barcelona", "Madrid", "Amsterdam", "London"],
    picture: "europe",
    ideas: [
      { title: "Oktoberfest Guide", text: "Enjoy classic Bavarian fun at Munich's Oktoberfest." },
      { title: "Vampire Vacations", text: "Take a vacation inspired by literature's great vampires." }
    ],
    slideshows: [
      { kind: "Venice", title: "Venice Slideshow", photos: "15 photos", picture: "venice-canal" },
      { kind: "Romance and Honeymoons", title: "Top 10 Cities for Singles", photos: "10 photos", picture: "cocktail" }
    ],
    clips: {
      "Recently Added": [
        { kind: "AMSTERDAM GUIDEBOOK", title: "Biking around Amsterdam", time: "02:29", picture: "amsterdam" },
        { kind: "NO RESERVATIONS", title: "The national dish of Spain", time: "27:00", picture: "fried-rice" },
        { kind: "TONY AND FRIENDS", title: "World-class chef Ferran Adria", time: "02:59", picture: "toledo" },
        { kind: "NO RESERVATIONS", title: "Tony's best moments", time: "01:57", picture: "rome-night" }
      ],
      "Highest Rated": [
        { kind: "NO RESERVATIONS", title: "The national dish of Spain", time: "27:00", picture: "fried-rice" },
        { kind: "TONY AND FRIENDS", title: "World-class chef Ferran Adria", time: "02:59", picture: "toledo" },
        { kind: "NO RESERVATIONS", title: "Tony's best moments", time: "01:57", picture: "rome-night" },
        { kind: "NO RESERVATIONS", title: "Tasting cheese in Paris", time: "48:09", picture: "paris-arch" }
      ],
      "Most Viewed": [
        { kind: "AMSTERDAM GUIDEBOOK", title: "Biking around Amsterdam", time: "02:29", picture: "amsterdam" },
        { kind: "DHANI'S CHALLENGE", title: "Cycling with the pros in Italy", time: "03:24", picture: "rome-trees" },
        { kind: "GHOST ADVENTURES", title: "A violent spirit possesses Zak", time: "02:39", picture: "edinburgh-turret" },
        { kind: "AMSTERDAM GUIDEBOOK", title: "Visit Anne Frank's house", time: "00:53", picture: "amsterdam-canal" }
      ]
    },
    guides: [
      { by: "Anthony Bourdain's Guide to", place: "Madrid", picture: "madrid" },
      { by: "Anthony Bourdain's Guide to", place: "Paris", picture: "louvre" }
    ]
  },
  North_America: {
    name: "North America",
    top: ["Cancun", "Chicago", "Kauai", "Kansas City", "Baltimore"],
    countries: {
      Bermuda: ["Hamilton"],
      Canada: ["Banff", "Calgary", "Edmonton", "Halifax", "Jasper", "Montreal", "Niagara Falls, ONT", "Ottawa", "Quebec City", "Toronto", "Vancouver", "Whistler", "Winnipeg"],
      Mexico: ["Acapulco", "Cabo San Lucas", "Cancun", "Cozumel", "Guadalajara", "Mexico City", "Monterrey", "Puerto Vallarta"],
      "United States": ["Albuquerque", "Anchorage", "Asheville", "Aspen", "Atlanta", "Atlantic City", "Austin", "Baltimore", "Berkeley", "Birmingham", "Boise", "Boston", "Boulder", "Branson", "Breckenridge", "Buffalo", "Cape Cod", "Carmel", "Charleston", "Charlotte", "Chattanooga", "Chicago", "Cleveland", "Colorado Springs", "Dallas", "Denver", "Detroit", "Flagstaff", "Fort Lauderdale", "Fort Myers", "Ft. Worth", "Grand Canyon", "Hawai'i (Big Island)", "Hilton Head", "Honolulu", "Houston", "Jackson", "Jacksonville", "Jupiter", "Kansas City", "Kauai", "Key West", "Knoxville", "La Jolla", "Lake Tahoe", "Lanai", "Las Vegas", "Little Rock", "Los Angeles", "Manchester", "Marco Island", "Martha's Vineyard", "Maui", "Memphis", "Miami", "Minneapolis-St. Paul", "Molokai", "Monterey", "Myrtle Beach", "Nantucket", "Napa Valley", "Nashville", "New Haven", "New Orleans", "New York", "Newport", "Niagara Falls", "Oklahoma City", "Omaha", "Orange County", "Orlando", "Palm Springs", "Panama City", "Park City", "Philadelphia", "Phoenix", "Pittsburgh", "Portland", "Providence", "Raleigh-Durham", "Reno", "Richmond", "Sacramento", "Salt Lake City", "San Antonio", "San Diego", "San Francisco", "San Jose", "Santa Fe", "Savannah", "Scottsdale", "Seattle", "Sedona", "St. Louis", "Tampa/St. Petersburg", "Tucson", "Tulsa", "Vail", "Washington DC", "West Palm Beach"]
    },
    poll: {
      question: "Which continent have you visited the most?",
      answers: ["North America", "South America", "Africa", "Asia", "Europe", "Oceania"]
    },
    guidebooks: ["Jasper", "Montreal", "Toronto", "Vancouver", "Whistler", "Cabo San Lucas", "Cancun", "Anchorage", "Aspen", "Atlanta", "Austin", "Baltimore", "Boston", "Branson", "Cape Cod", "Charleston", "Chicago", "Denver", "Fort Lauderdale", "Grand Canyon", "Hawai'i (Big Island)", "Hilton Head", "Honolulu", "Kansas City", "Key West", "Las Vegas", "Los Angeles", "Maui", "Memphis", "Miami", "Myrtle Beach", "Napa Valley", "Nashville", "New Orleans", "New York", "Oklahoma City", "Orlando", "Philadelphia", "Phoenix", "Portland", "San Diego", "San Francisco", "Santa Fe", "Savannah", "Seattle", "Sedona", "St. Louis", "Washington DC"],
    picture: "north-america",
    ideas: [
      { title: "Top 5 Thanksgiving Parades", text: "Here are our picks for the country's top 5 Thanksgiving parades." },
      { title: "Thanksgiving Travel Tips", text: "Ease into Thanksgiving with these holiday travel tips." }
    ],
    slideshows: [
      { kind: "Romance and Honeymoons", title: "Top 10 Cities for Singles", photos: "10 photos", picture: "cocktail" },
      { kind: "Bert the Conqueror", title: "Massachusetts", photos: "9 photos", picture: "boston" }
    ],
    clips: {
      "Recently Added": [
        { kind: "MAUI GUIDEBOOK", title: "Escape to Kahala", time: "02:39", picture: "hawaii" },
        { kind: "GHOST ADVENTURES", title: "Eerie evidence at Gettysburg", time: "02:08", picture: "tennessee" },
        { kind: "BERT THE CONQUEROR", title: "Bert braves a Wicked coaster", time: "03:34", picture: "coaster" }
      ],
      "Highest Rated": [
        { kind: "MAN V. FOOD", title: "Italy arrives in Niagara Falls", time: "02:05", picture: "pizza" },
        { kind: "MAN V. FOOD", title: "Adam's animal instinct", time: "02:45", picture: "steak" },
        { kind: "A SIDE OF CITY", title: "Bring a poncho for this ride", time: "59:29", picture: "niagara" },
        { kind: "MAN V. FOOD", title: "Adam falls in love", time: "01:53", picture: "grill" }
      ],
      "Most Viewed": [
        { kind: "ASYLUM OF THE DAMNED", title: "Stranded souls in an abandoned asylum", time: "03:50", picture: "abandoned" },
        { kind: "TONY AND FRIENDS", title: "French chef discusses American cuisine", time: "03:28", picture: "burger" }
      ]
    },
    guides: [
      { by: "Adam's Guide to", place: "Knoxville", picture: "tennessee", path: "TV_Shows/Man_V_Food/Episodes_Travel_Guides/ci.Knoxville.map" }
    ]
  },
  Caribbean: {
    name: "Caribbean",
    top: ["San Juan", "Grand Cayman", "Montserrat", "Nassau-Paradise Island", "St. Kitts"],
    countries: {
      Antigua: ["Antigua"],
      Aruba: ["Aruba"],
      Bahamas: ["Grand Bahama", "Nassau-Paradise Island", "Out Islands"],
      Barbados: ["Barbados"],
      "Cayman Islands": ["Cayman Brac", "Grand Cayman", "Little Cayman"],
      Cuba: ["Havana", "Santiago de Cuba", "Trinidad", "Varadero"],
      "Dominican Republic": ["Santo Domingo"],
      Jamaica: ["Kingston"],
      Montserrat: ["Montserrat"],
      "Puerto Rico": ["San Juan"],
      "Saint Kitts and Nevis": ["Nevis", "St. Kitts"],
      "Trinidad and Tobago": ["Trinidad and Tobago"],
      "Virgin Islands (US)": ["St. Croix", "St. John", "St. Thomas"]
    },
    guidebooks: ["Grand Cayman", "Little Cayman", "Santo Domingo", "San Juan"],
    picture: "caribbean",
    ideas: [],
    slideshows: [
      { kind: "Bars", title: "Sexiest Beach Bars", photos: "10 photos", picture: "puerto-rico" },
      { kind: "Budget Travel", title: "Dollar-Friendly Destinations", photos: "10 photos", picture: "buenos-aires-sunset" }
    ],
    clips: {
      "Recently Added": [
        { kind: "MAN V. FOOD", title: "Adam's Puerto Rican style", time: "01:58", picture: "plate" },
        { kind: "SAMANTHA BROWN", title: "Sam's Top 5 from Jamaica", time: "01:39", picture: "coast" },
        { kind: "MAN V. FOOD", title: "Adam's beefiest battle", time: "02:36", picture: "grill" },
        { kind: "A SIDE OF CITY", title: "Explore Old San Juan", time: "02:38", picture: "puerto-rico" }
      ],
      "Highest Rated": [
        { kind: "MAN V. FOOD", title: "Adam's Puerto Rican style", time: "01:58", picture: "plate" },
        { kind: "SAMANTHA BROWN", title: "Sam's Top 5 from Jamaica", time: "01:39", picture: "coast" },
        { kind: "MAN V. FOOD", title: "Adam's beefiest battle", time: "02:36", picture: "grill" },
        { kind: "A SIDE OF CITY", title: "Explore Old San Juan", time: "02:38", picture: "puerto-rico" }
      ],
      "Most Viewed": [
        { kind: "BIKINI BEACH BLAST", title: "Bridget's top picks in Jamaica", time: "02:57", picture: "coast-rocks" },
        { kind: "SAMANTHA BROWN", title: "Sam's Top 5 for a Caribbean Cruise", time: "00:48", picture: "cruise" },
        { kind: "BIZARRE FOODS", title: "Andrew recalls his Puerto Rico adventure", time: "04:11", picture: "iguana" },
        { kind: "SAN JUAN GUIDEBOOK", title: "Get a taste of San Juan", time: "02:37", picture: "plate" }
      ]
    },
    guides: [
      { by: "Adam's Guide to", place: "Puerto Rico", picture: "puerto-rico" },
      { by: "Anthony Bourdain's Guide to", place: "Caribbean Island Hopping", picture: "cruise" }
    ]
  },
  Central_America: {
    name: "Central America",
    top: [],
    countries: {
      "Costa Rica": ["San Jose"],
      Guatemala: ["Guatemala City"],
      Panama: ["Panama City"]
    },
    guidebooks: [],
    picture: "central-america",
    ideas: [],
    slideshows: [
      { kind: "Costa Rica", title: "More Global Explorers Compass Photos", photos: "13 photos", picture: "volcano" },
      { kind: "Costa Rica", title: "Global Explorers Compass Photos", photos: "8 photos", picture: "monkey" }
    ],
    clips: {
      "": [
        { kind: "COSTA RICA", title: "Bridget heats things up in Costa Rica", time: "00:53", picture: "coast" },
        { kind: "PANAMA CITY GUIDEBOOK", title: "Journey to Panama City", time: "02:36", picture: "panama" },
        { kind: "CENTRAL AMERICA", title: "Mombo zip-line tour", time: "01:35", picture: "gorge" },
        { kind: "CENTRAL AMERICA", title: "La Gran Francia Hotel", time: "01:21", picture: "hotel" }
      ]
    },
    guides: [
      { by: "Samantha Brown's Guide to", place: "Guanacaste", picture: "coast" },
      { by: "Samantha Brown's Guide to", place: "Central Valley", picture: "crater" }
    ]
  },
  South_America: {
    name: "South America",
    top: [],
    countries: {
      Argentina: ["Buenos Aires"],
      Brazil: ["Rio de Janeiro", "Sao Paulo"],
      Chile: ["Santiago", "Vina del Mar"],
      Colombia: ["Bogota"],
      Ecuador: ["Quito"],
      Peru: ["Arequipa", "Cusco", "Lima"],
      Venezuela: ["Caracas", "Merida"]
    },
    guidebooks: ["Buenos Aires", "Rio de Janeiro", "Vina del Mar", "Quito", "Cusco"],
    picture: "south-america",
    ideas: [],
    slideshows: [
      { kind: "Romance and Honeymoons", title: "Top 10 Cities for Singles", photos: "10 photos", picture: "cocktail" },
      { kind: "Budget Travel", title: "Dollar-Friendly Destinations", photos: "10 photos", picture: "buenos-aires-sunset" }
    ],
    clips: {
      "Recently Added": [
        { kind: "BIZARRE FOODS", title: "Andrew eats pickled fish head", time: "04:34", picture: "soup" },
        { kind: "BIZARRE FOODS", title: "Andrew eats grilled cowhide", time: "02:33", picture: "grill" },
        { kind: "DHANI'S CHALLENGE", title: "Sexy beach bumpin' in Brazil", time: "04:42", picture: "rio-beach" },
        { kind: "IN THE KITCHEN", title: "Learn how to cook rabbit", time: "02:59", picture: "steak" }
      ],
      "Highest Rated": [
        { kind: "DHANI'S CHALLENGE", title: "Sexy beach bumpin' in Brazil", time: "04:42", picture: "rio-beach" },
        { kind: "IN THE KITCHEN", title: "Learn how to cook rabbit", time: "02:59", picture: "steak" },
        { kind: "DHANI JONES", title: "Grab your ball and let's go", time: "01:45", picture: "rugby" },
        { kind: "NO RESERVATIONS", title: "Tony samples Ecuador's best", time: "02:47", picture: "andes" }
      ],
      "Most Viewed": [
        { kind: "DHANI'S CHALLENGE", title: "Sexy beach bumpin' in Brazil", time: "04:42", picture: "rio-beach" },
        { kind: "BIZARRE FOODS", title: "Andrew eats iguana eggs in Grenada", time: "04:35", picture: "iguana" },
        { kind: "NO RESERVATIONS", title: "Tony samples Ecuador's best", time: "02:47", picture: "andes" },
        { kind: "RIO DE JANEIRO GUIDEBOOK", title: "Brazil's beach culture", time: "02:32", picture: "surfer" }
      ]
    },
    guides: [
      { by: "Andrew Zimmern's Guide to", place: "Buenos Aires", picture: "buenos-aires-caminito" },
      { by: "Dhani Jones' Guide to", place: "Brazil", picture: "rio-hills" }
    ]
  },
  Middle_East: {
    name: "Middle East",
    top: [],
    countries: {
      Israel: ["Jerusalem", "Tel Aviv"],
      Kuwait: ["Kuwait City"],
      "Saudi Arabia": ["Riyadh"],
      "United Arab Emirates": ["Dubai"]
    },
    guidebooks: [],
    picture: "middle-east",
    ideas: [
      { title: "Bling! Luxury Food Around the Globe", text: "Indulge in these luxury foods from around the globe." }
    ],
    slideshows: [
      { kind: "Tel Aviv", title: "Slideshow", photos: "8 photos", picture: "dubai-shore" },
      { kind: "Jerusalem", title: "Slideshow", photos: "6 photos", picture: "jerusalem" }
    ],
    clips: {
      "": [
        { kind: "NO RESERVATIONS", title: "Home-cooked meal at Maguy's", time: "02:40", picture: "meze" },
        { kind: "TONY AND FRIENDS", title: "Tony's security on the road", time: "02:31", picture: "desert" },
        { kind: "TONY AND FRIENDS", title: "Bourdain is back in Beirut", time: "02:18", picture: "meze" },
        { kind: "NO RESERVATIONS", title: "Tony tries Iraqi food in Dubai", time: "48:23", picture: "dubai-night" }
      ]
    },
    guides: [
      { by: "Anthony Bourdain's Guide to", place: "Back to Beirut", picture: "meze" }
    ]
  },
  Africa: {
    name: "Africa",
    top: [],
    countries: {
      Egypt: ["Cairo"],
      Morocco: ["Marrakech"],
      "South Africa": ["Cape Town", "Durban", "Johannesburg", "Pretoria"],
      Tunisia: ["Tunis"]
    },
    guidebooks: [],
    picture: "africa",
    ideas: [],
    slideshows: [
      { kind: "Budget Travel", title: "Dollar-Friendly Destinations", photos: "10 photos", picture: "buenos-aires-sunset" },
      { kind: "Romance and Honeymoons", title: "Top 10 Cities for Singles", photos: "10 photos", picture: "cocktail" }
    ],
    clips: {
      "Recently Added": [
        { kind: "NO RESERVATIONS", title: "Tony tours a war-torn hotel", time: "02:43", picture: "abandoned" },
        { kind: "TONY AND FRIENDS", title: "Why should we help others?", time: "02:58", picture: "palms" },
        { kind: "TONY AND FRIENDS", title: "Walking alone in the Congo", time: "02:18", picture: "balloon" },
        { kind: "DHANI'S CHALLENGE", title: "Play Soccer in South Africa", time: "04:00", picture: "rugby" }
      ],
      "Highest Rated": [
        { kind: "NO RESERVATIONS", title: "Tony tours a war-torn hotel", time: "02:43", picture: "abandoned" },
        { kind: "TONY AND FRIENDS", title: "Why should we help others?", time: "02:58", picture: "palms" },
        { kind: "TONY AND FRIENDS", title: "Walking alone in the Congo", time: "02:18", picture: "balloon" },
        { kind: "DHANI'S CHALLENGE", title: "Play Soccer in South Africa", time: "04:00", picture: "rugby" }
      ],
      "Most Viewed": [
        { kind: "DHANI'S CHALLENGE", title: "Dhani wrestles his way to the top", time: "03:09", picture: "giraffe" },
        { kind: "IN THE KITCHEN", title: "Prepare a tasty treat for kids", time: "02:59", picture: "fruit" },
        { kind: "DHANI JONES", title: "Top 10 reasons to love Senegal", time: "02:50", picture: "palms" },
        { kind: "BIKINI BEACH BLAST", title: "Bridget talks turn-ons in Morocco", time: "03:03", picture: "morocco" }
      ]
    },
    guides: [
      { by: "Dhani Jones' Guide to", place: "South Africa", picture: "cape-town" }
    ]
  },
  Asia: {
    name: "Asia",
    top: ["Macau", "Yokohama", "Dalian", "Ho Chi Minh", "Kuala Lumpur"],
    countries: {
      Cambodia: ["Phnom Penh"],
      China: ["Beijing", "Dalian", "Hong Kong", "Qingdao", "Shanghai", "Shenyang", "Tianjin", "Xiamen"],
      India: ["Mumbai (Bombay)", "New Delhi"],
      Japan: ["Fukuoka", "Hiroshima", "Kyoto", "Nagasaki", "Nagoya", "Osaka", "Sapporo", "Tokyo", "Yokohama"],
      "Korea, Republic of": ["Seoul"],
      Laos: ["Vientiane"],
      Macau: ["Macau"],
      Malaysia: ["Johor Bahru", "Kuala Lumpur", "Langkawi", "Malacca", "Penang"],
      Philippines: ["Boracay", "Manila"],
      Russia: ["Moscow", "St Petersburg"],
      Singapore: ["Singapore"],
      Taiwan: ["Taipei"],
      Thailand: ["Bangkok", "Chiang Mai", "Phuket"],
      Vietnam: ["Hanoi", "Ho Chi Minh"]
    },
    poll: {
      question: "If you could join Sam anywhere in Asia, where would you want to go?",
      answers: ["Japan", "Bali", "Singapore", "Thailand"]
    },
    guidebooks: ["Beijing"],
    picture: "asia",
    ideas: [
      { title: "Bling! Luxury Food Around the Globe", text: "Indulge in these luxury foods from around the globe." }
    ],
    slideshows: [
      { kind: "Best Beach Vacations", title: "India's Beaches", photos: "5 photos", picture: "india-beach" },
      { kind: "Romance and Honeymoons", title: "Top 10 Cities for Singles", photos: "10 photos", picture: "cocktail" }
    ],
    clips: {
      "Recently Added": [
        { kind: "BIZARRE FOODS", title: "Pumpkin Squash Dessert", time: "04:34", picture: "market" },
        { kind: "SAMANTHA BROWN", title: "Sam's Hong Kong Top 5", time: "01:14", picture: "hong-kong" },
        { kind: "SAMANTHA BROWN", title: "Sam's Top 5 from Cambodia", time: "01:33", picture: "angkor" },
        { kind: "BIZARRE FOODS", title: "Andrew Eats Rotten Baby Fish", time: "04:34", picture: "soup" }
      ],
      "Highest Rated": [
        { kind: "NO RESERVATIONS", title: "Behind the scenes in India", time: "02:54", picture: "dosa" },
        { kind: "SAMANTHA BROWN", title: "Sam's Top 5 from Japan", time: "01:22", picture: "tokyo-pagoda" },
        { kind: "", title: "Samantha Brown: Singapore", time: "01:48", picture: "singapore" },
        { kind: "TONY AND FRIENDS", title: "Bourdain is back in Beirut", time: "02:18", picture: "meze" }
      ],
      "Most Viewed": [
        { kind: "IN THE KITCHEN", title: "Learn to cook yummy beef skewers", time: "03:04", picture: "grill" },
        { kind: "BIZARRE FOODS", title: "Andrew's Top 5 things to do in Thailand", time: "02:29", picture: "bangkok" },
        { kind: "IN THE KITCHEN", title: "Andrew cooks delicious Thai soup", time: "02:54", picture: "street-food" },
        { kind: "DHANI JONES", title: "How to stay fit on the road", time: "02:45", picture: "bangkok-gate" }
      ]
    },
    guides: [
      { by: "Samantha Brown's Guide to", place: "Malaysia", picture: "malaysia" },
      { by: "Samantha Brown's Guide to", place: "Vietnam", picture: "vietnam" }
    ]
  },
  Oceania: {
    name: "Oceania",
    top: [],
    countries: {
      Australia: ["Adelaide", "Brisbane", "Canberra", "Hobart", "Melbourne", "Perth", "Sydney"],
      Guam: ["Agana"],
      Indonesia: ["Bali", "Jakarta"],
      "New Zealand": ["Auckland", "Christchurch", "Wellington"]
    },
    guidebooks: [],
    picture: "oceania",
    ideas: [],
    slideshows: [
      { kind: "Romance and Honeymoons", title: "Top 10 Cities for Singles", photos: "10 photos", picture: "cocktail" },
      { kind: "Samantha Brown", title: "Bali", photos: "10 photos", picture: "bali" }
    ],
    clips: {
      "Recently Added": [
        { kind: "SAMANTHA BROWN", title: "Sam's Top 5 from Bali", time: "01:37", picture: "bali" },
        { kind: "SAM'S TRAVEL TIPS", title: "Find the true Bali experience", time: "01:10", picture: "bali-dusk" },
        { kind: "", title: "Missing Scene: Philippines", time: "02:16", picture: "manila" },
        { kind: "BIKINI BEACH BLAST", title: "Bridget's turn-ons in Australia", time: "02:41", picture: "surf" }
      ],
      "Highest Rated": [
        { kind: "SAMANTHA BROWN", title: "Sam's Top 5 from Bali", time: "01:37", picture: "bali" },
        { kind: "SAM'S TRAVEL TIPS", title: "Find the true Bali experience", time: "01:10", picture: "bali-dusk" },
        { kind: "", title: "Missing Scene: Philippines", time: "02:16", picture: "manila" },
        { kind: "IN THE KITCHEN", title: "Andrew cooks Indonesian shrimp", time: "03:04", picture: "fried-rice" }
      ],
      "Most Viewed": [
        { kind: "BIKINI BEACH BLAST", title: "Bridget's turn-ons in Australia", time: "02:41", picture: "surf" },
        { kind: "BIZARRE FOODS", title: "Check out an awesome Aussie food cart", time: "03:06", picture: "sandwich" },
        { kind: "", title: "Missing Scene: Philippines", time: "02:16", picture: "manila" },
        { kind: "DHANI JONES", title: "Learn Australian surf lifesaving", time: "03:59", picture: "surfer" }
      ]
    },
    guides: [
      { by: "Dhani Jones' Guide to", place: "New Zealand", picture: "new-zealand" },
      { by: "Dhani Jones' Guide to", place: "Australia", picture: "sydney-opera-house" }
    ]
  }
}
