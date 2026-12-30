import { guides } from "./guides.js";

export const cities = {
  "Europe/France/Paris": {
    name: "Paris",
    spot: [232, 81],
    greeting: "Bienvenue! The City of Lights is for lovers, mon ami.",
    overview: "Lovers flock from all over the world for Paris' legendary romance. Wander the banks of the Seine, admire the paintings in the Louvre and enjoy what Paris is famous for: the Eiffel Tower, the Arc de Triomphe, Notre Dame and the haute couture.",
    videos: [
      { title: "Overview", count: "1 clip", picture: "paris-river" },
      { title: "Places to Stay", count: "4 clips", picture: "hotel" },
      { title: "Food & Wine", count: "8 clips", picture: "pastry" },
      { title: "Things to Do", count: "10 clips", picture: "paris-arch" }
    ],
    slideshow: { title: "Paris Slideshow", picture: "paris-notre-dame", path: "Europe/France/Paris/Slideshow_Paris_Slideshow" },
    picture: "paris",
    ideas: [],
    slideshows: [
      { kind: "No Reservations", title: "Paris Photos", photos: "11 photos", picture: "paris-rooftops" },
      { kind: "No Reservations", title: "Paris Journal", photos: "7 photos", picture: "paris-statue" }
    ],
    clips: {
      "Recently Added": [
        { kind: "BIZARRE FOODS", title: "Andrew samples sweets in Paris", time: "04:03", picture: "pastry" },
        { kind: "PARIS GUIDEBOOK", title: "Hotel Pont Royal", time: "02:30", picture: "hotel" },
        { kind: "PARIS GUIDEBOOK", title: "Learn about Bastille Day", time: "02:47", picture: "paris-arch" }
      ],
      "Highest Rated": [
        { kind: "BIZARRE FOODS", title: "Andrew samples sweets in Paris", time: "04:03", picture: "pastry" },
        { kind: "PARIS GUIDEBOOK", title: "Hotel Pont Royal", time: "02:30", picture: "hotel" },
        { kind: "PARIS GUIDEBOOK", title: "Marmottan Monet Museum", time: "02:35", picture: "paris-notre-dame" }
      ],
      "Most Viewed": [
        { kind: "PARIS GUIDEBOOK", title: "Take a tour of Paris", time: "02:17", picture: "paris-river" },
        { kind: "PARIS GUIDEBOOK", title: "Explore the Louvre", time: "01:52", picture: "louvre" },
        { kind: "BIZARRE FOODS", title: "Andrew samples sweets in Paris", time: "04:03", picture: "pastry" }
      ]
    },
    guides: [
      { by: "Anthony Bourdain's Guide to", place: "Paris", picture: "louvre" }
    ]
  },
  "Europe/United_Kingdom/London": {
    name: "London",
    spot: [229, 78],
    greeting: "London calling! Have a spot of tea, old chap.",
    overview: "World-class fashion and theatre, unrivalled music and clubbing, and a stunning, eclectic array of bars and restaurants are all wrapped up in a city built on historical grandeur. London is chic, royal, cutting-edge, ever-changing and always fascinating.",
    videos: [
      { title: "Overview", count: "1 clip", picture: "london-parliament" },
      { title: "Places to Stay", count: "2 clips", picture: "hotel" },
      { title: "Food & Wine", count: "5 clips", picture: "beer" },
      { title: "Things to Do", count: "12 clips", picture: "london-bridge" }
    ],
    slideshow: { title: "London Slideshow", picture: "london-eye" },
    picture: "london",
    ideas: [
      { title: "Top 10 Cities for Singles", text: "Bring your best wingman and visit one of these top cities for singles." }
    ],
    slideshows: [
      { kind: "Travel Tips", title: "Top 10 Vacation Spots", photos: "10 photos", picture: "rome-side" },
      { kind: "Romance and Honeymoons", title: "Top 10 Cities for Singles", photos: "10 photos", picture: "cocktail" }
    ],
    clips: {
      "Recently Added": [
        { kind: "LONDON GUIDEBOOK", title: "Explore London's parks", time: "02:18", picture: "london-tower" },
        { kind: "DHANI JONES", title: "Getting loaded with English rugby team", time: "02:45", picture: "rugby" },
        { kind: "LONDON GUIDEBOOK", title: "Tour the city sights", time: "03:01", picture: "london-parliament" }
      ],
      "Highest Rated": [
        { kind: "LONDON GUIDEBOOK", title: "Explore London's parks", time: "02:18", picture: "london-tower" },
        { kind: "DHANI JONES", title: "Getting loaded with English rugby team", time: "02:45", picture: "rugby" },
        { kind: "LONDON GUIDEBOOK", title: "Tour the city sights", time: "03:01", picture: "london-parliament" }
      ],
      "Most Viewed": [
        { kind: "DHANI JONES", title: "Getting loaded with English rugby team", time: "02:45", picture: "rugby" },
        { kind: "LONDON GUIDEBOOK", title: "Explore London's parks", time: "02:18", picture: "london-tower" },
        { kind: "LONDON GUIDEBOOK", title: "See London by foot", time: "02:51", picture: "london-big-ben" }
      ]
    },
    guides: [
      { by: "Dhani Jones' Guide to", place: "England", picture: "london-bridge" }
    ]
  },
  "North_America/United_States/New_York/New_York": {
    name: "New York",
    spot: [131, 90],
    greeting: "You lookin' at me? Welcome to NYC, tough guy.",
    overview: "New York City, the Big Apple, the City That Never Sleeps! Home to treasures like the Statue of Liberty, the Empire State Building, Central Park, Broadway and Rockefeller Center, New York has something for anyone, no matter where they come from.",
    videos: [
      { title: "Overview", count: "1 clip", picture: "new-york-bridge" },
      { title: "Places to Stay", count: "1 clip", picture: "hotel" },
      { title: "Food & Wine", count: "5 clips", picture: "pizza" },
      { title: "Things to Do", count: "5 clips", picture: "new-york-statue" }
    ],
    slideshow: { title: "New York Slideshow", picture: "new-york-bridge" },
    picture: "new-york",
    ideas: [
      { title: "Extreme Wild Parties", text: "We're taking you to the world's most extreme wild parties." }
    ],
    slideshows: [
      { kind: "Food", title: "US Farmers Markets", photos: "7 photos", picture: "market" },
      { kind: "No Reservations", title: "Techniques", photos: "10 photos", picture: "herbs" }
    ],
    clips: {
      "Recently Added": [
        { kind: "NO RESERVATIONS", title: "A perfect bacon cheeseburger", time: "04:00", picture: "burger" },
        { kind: "NO RESERVATIONS", title: "How to cook the perfect omelet", time: "02:33", picture: "omelet" },
        { kind: "NO RESERVATIONS", title: "Bourdain gives a cutting lesson", time: "02:05", picture: "herbs" }
      ],
      "Highest Rated": [
        { kind: "NO RESERVATIONS", title: "How to cook the perfect omelet", time: "02:33", picture: "omelet" },
        { kind: "NO RESERVATIONS", title: "The art of deboning a chicken", time: "04:05", picture: "steak" },
        { kind: "TONY AND FRIENDS", title: "A chat with Tom Colicchio", time: "02:50", picture: "cocktail" }
      ],
      "Most Viewed": [
        { kind: "TONY AND FRIENDS", title: "Tony dishes with a New York foodie", time: "02:20", picture: "new-york-statue" },
        { kind: "CHOWDOWN COUNTDOWN", title: "Chowdown Countdown Top 5 Pizza", time: "02:56", picture: "pizza" },
        { kind: "CHOWDOWN COUNTDOWN", title: "Chowdown Countdown Top 5 Sandwiches", time: "02:40", picture: "sandwich" }
      ]
    },
    guides: [
      { by: "Meet the Natives' Guide to", place: "New York", picture: "new-york-bridge" }
    ]
  },
  "Asia/Japan/Tokyo": {
    name: "Tokyo",
    spot: [414, 95],
    greeting: "Konnichiwa! Welcome to the Land of the Rising Sun.",
    videos: [],
    picture: "tokyo",
    ideas: [],
    slideshows: [
      { kind: "Food", title: "Bling! Luxury Food Around the Globe", photos: "7 photos", picture: "cocktail" },
      { kind: "Samantha Brown", title: "Japan", photos: "11 photos", picture: "fuji" }
    ],
    clips: {
      "Recently Added": [
        { kind: "", title: "Too Mad For TV: Japan", time: "01:30", picture: "tokyo-lantern" },
        { kind: "TOKYO GUIDEBOOK", title: "Tour Tokyo's Fish Market", time: "03:35", picture: "noodles" },
        { kind: "BIZARRE FOODS", title: "A private lunch with a sushi master", time: "03:38", picture: "tokyo-sushi" }
      ],
      "Highest Rated": [
        { kind: "TOKYO GUIDEBOOK", title: "Tour Tokyo's Fish Market", time: "03:35", picture: "noodles" },
        { kind: "BIZARRE FOODS", title: "A private lunch with a sushi master", time: "03:38", picture: "tokyo-sushi" },
        { kind: "NO RESERVATIONS", title: "Tony has the perfect cocktail in Tokyo", time: "03:16", picture: "cocktail" }
      ],
      "Most Viewed": [
        { kind: "NO RESERVATIONS", title: "Tony answers your burning questions", time: "02:29", picture: "tokyo-gate" },
        { kind: "BIZARRE FOODS", title: "A private lunch with a sushi master", time: "03:38", picture: "tokyo-sushi" },
        { kind: "TONY AND FRIENDS", title: "Tony visits Tokyo with Chef Morimoto", time: "04:55", picture: "tokyo-temple" }
      ]
    },
    guides: [
      { by: "Andrew Zimmern's Guide to", place: "Tokyo", picture: "tokyo-pagoda" }
    ]
  },
  "Europe/Czech_Republic/Prague": {
    name: "Prague",
    spot: [247, 80],
    greeting: "Prague is known as Mother of Cities ... so no back talk!",
    overview: "The beautiful and historic city of Prague lies in the heart of Europe and is home to Charles Bridge, Wenceslas Square and the river Vltava. It has a rich artistic and cultural heritage which is reflected in its splendid art nouveau architecture.",
    videos: [
      { title: "Overview", count: "1 clip", picture: "prague-castle" },
      { title: "Places to Stay", count: "1 clip", picture: "hotel" },
      { title: "Food & Wine", count: "1 clip", picture: "beer" },
      { title: "Things to Do", count: "2 clips", picture: "prague-nave" }
    ],
    slideshow: { title: "Prague Slideshow", picture: "prague-hall" },
    picture: "prague",
    ideas: [],
    slideshows: [
      { kind: "Art, Music and Culture", title: "World's Best Castles", photos: "10 photos", picture: "prague-castle" },
      { kind: "Prague", title: "Prague Slideshow", photos: "9 photos", picture: "prague-nave" }
    ],
    clips: {
      "": [
        { kind: "PRAGUE GUIDEBOOK", title: "Musical Hotel Aria", time: "02:11", picture: "prague-organ" },
        { kind: "NO RESERVATIONS", title: "Tony tries the local microbrew", time: "03:36", picture: "beer" },
        { kind: "PRAGUE GUIDEBOOK", title: "Take a tour of Prague", time: "03:03", picture: "prague-hall" }
      ]
    },
    guides: []
  },
  "South_America/Brazil/Rio_De_Janeiro": {
    name: "Rio de Janeiro",
    spot: [169, 165],
    greeting: "Boa vinda! Get ready to samba in the land of Carnival.",
    overview: "Welcome to Rio, this wonderful Brazilian city! Come and meet the Girl from Ipanema, see the beautiful beaches and lush rain forest from the awesome Sugar Loaf and enjoy the glitzy nightlife of the Carnival city!",
    videos: [
      { title: "Overview", count: "1 clip", picture: "rio-beach" },
      { title: "Places to Stay", count: "1 clip", picture: "hotel" },
      { title: "Food & Wine", count: "1 clip", picture: "cocktail" },
      { title: "Things to Do", count: "5 clips", picture: "rio-hills" }
    ],
    picture: "rio-de-janeiro",
    ideas: [],
    slideshows: [
      { kind: "Dhani Jones", title: "Behind-the-Scenes in Brazil", photos: "11 photos", picture: "rio-arches" },
      { kind: "Seven Wonders of the World", title: "7 New Wonders of the World", photos: "7 photos", picture: "rome-colosseum" }
    ],
    clips: {
      "Recently Added": [
        { kind: "DHANI'S CHALLENGE", title: "Sexy beach bumpin' in Brazil", time: "04:42", picture: "rio-beach" },
        { kind: "DHANI JONES", title: "Grab your ball and let's go", time: "01:45", picture: "rugby" },
        { kind: "RIO DE JANEIRO GUIDEBOOK", title: "See Rio's famous statue", time: "02:15", picture: "rio-bay" }
      ],
      "Highest Rated": [
        { kind: "DHANI'S CHALLENGE", title: "Sexy beach bumpin' in Brazil", time: "04:42", picture: "rio-beach" },
        { kind: "DHANI JONES", title: "Grab your ball and let's go", time: "01:45", picture: "rugby" },
        { kind: "RIO DE JANEIRO GUIDEBOOK", title: "Explore Rio de Janeiro", time: "03:26", picture: "rio-hills" }
      ],
      "Most Viewed": [
        { kind: "DHANI'S CHALLENGE", title: "Sexy beach bumpin' in Brazil", time: "04:42", picture: "rio-beach" },
        { kind: "RIO DE JANEIRO GUIDEBOOK", title: "See Rio's famous statue", time: "02:15", picture: "rio-bay" },
        { kind: "RIO DE JANEIRO GUIDEBOOK", title: "Brazil's beach culture", time: "02:32", picture: "surfer" }
      ]
    },
    guides: [
      { by: "Dhani Jones' Guide to", place: "Brazil", picture: "rio-hills" }
    ]
  },
  "Oceania/Australia/Sydney": {
    name: "Sydney",
    spot: [431, 182],
    greeting: "G'day, mate! Get to know the world Down Under.",
    overview: "From world famous icons such as the Opera House and Harbour Bridge, to the golden sands of Bondi Beach, Sydney is a melting pot of cultural diversity and irrepressible energy. Lively and colourful, this is a city for the young and young at heart.",
    videos: [
      { title: "Food & Wine", count: "1 clip", picture: "cocktail" },
      { title: "Things to Do", count: "1 clip", picture: "sydney-rocks" }
    ],
    picture: "sydney",
    ideas: [
      { title: "Top 10 Cities for Singles", text: "Bring your best wingman and visit one of these top cities for singles." }
    ],
    slideshows: [
      { kind: "Romance and Honeymoons", title: "Top 10 Cities for Singles", photos: "10 photos", picture: "cocktail" },
      { kind: "Dhani Jones", title: "Australia", photos: "13 photos", picture: "sydney-harbor" }
    ],
    clips: {
      "": [
        { kind: "DHANI JONES", title: "Learn Australian surf lifesaving", time: "03:59", picture: "surfer" },
        { kind: "DHANI JONES", title: "Mr. Jones gets worked over Down Under", time: "02:38", picture: "surf" },
        { kind: "SYDNEY GUIDEBOOK", title: "Sydney's Opera House", time: "02:13", picture: "sydney-sails" }
      ]
    },
    guides: [
      { by: "Dhani Jones' Guide to", place: "Australia", picture: "sydney-opera-house" }
    ]
  },
  "Europe/Italy/Rome": {
    name: "Rome",
    spot: [244, 91],
    greeting: "Ciao, mi amore! You'll never tire of the Eternal City.",
    overview: "Capital of Faith and Culture, Rome is the birthplace of western civilization, where past and present join together in perfect harmony. The “Eternal City” provides the most spectacular backdrop for history and passion in the entire world.",
    videos: [
      { title: "Overview", count: "1 clip", picture: "rome-side" },
      { title: "Places to Stay", count: "1 clip", picture: "hotel" },
      { title: "Food & Wine", count: "1 clip", picture: "pizza" },
      { title: "Things to Do", count: "2 clips", picture: "rome-night" }
    ],
    slideshow: { title: "Rome Slideshow", picture: "rome-trees" },
    picture: "rome",
    ideas: [],
    slideshows: [
      { kind: "No Reservations", title: "Anthony Bourdain's Favorite Episodes", photos: "10 photos", picture: "street-food" },
      { kind: "No Reservations", title: "Rome Journal", photos: "11 photos", picture: "rome-night" }
    ],
    clips: {
      "": [
        { kind: "ROME GUIDEBOOK", title: "Rome's culinary tours", time: "03:37", picture: "pizza" },
        { kind: "ROME GUIDEBOOK", title: "Rome's vibrant Hotel Art", time: "02:34", picture: "hotel" },
        { kind: "ROME GUIDEBOOK", title: "Rome's neighborhoods", time: "02:49", picture: "rome-trees" }
      ]
    },
    guides: [
      { by: "Dhani Jones' Guide to", place: "Italy", picture: "rome-side" },
      { by: "Samantha Brown's Guide to", place: "Milan", picture: "milan" }
    ]
  },
  "Europe/United_Kingdom/Edinburgh": {
    name: "Edinburgh",
    spot: [225, 71],
    greeting: "Welcome to Edinburgh, the capital of bonny Scotland!",
    overview: "The Scottish capital's long and rich history is brought to life by its majestic cliff-top castle. Home to the Scottish Parliament, the city explodes with festivity during Hogmanay in the winter and the legendary Edinburgh Festival in the summer.",
    videos: [],
    slideshow: { title: "Edinburgh Slideshow", picture: "edinburgh-hills" },
    picture: "edinburgh",
    ideas: [
      { title: "Top 10 Burlesque Shows", text: "Check out the top 10 burlesque shows around the world." },
      { title: "Family-Friendly New Year's Eve Parties", text: "Brings the kids to these family-friendly New Year's Eve parties." }
    ],
    slideshows: [
      { kind: "Holiday Getaways", title: "New Year's Eve Around the World", photos: "10 photos", picture: "fireworks" },
      { kind: "Art, Music and Culture", title: "World's Best Castles", photos: "10 photos", picture: "prague-castle" }
    ],
    clips: {
      "": [
        { kind: "GHOST ADVENTURES", title: "Hear the cries of a child in Edinburgh", time: "00:24", picture: "edinburgh-turret" },
        { kind: "DHANI JONES", title: "Taking on the caber toss in Scotland", time: "01:36", picture: "edinburgh-hills" },
        { kind: "GHOST ADVENTURES", title: "Zak recalls the Edinburgh Vaults", time: "01:41", picture: "edinburgh-crags" }
      ]
    },
    guides: [
      { by: "Dhani Jones' Guide to", place: "Scotland", picture: "edinburgh-hills" },
      { by: "Dhani Jones' Guide to", place: "England", picture: "london-bridge" }
    ]
  },
  "South_America/Argentina/Buenos_Aires": {
    name: "Buenos Aires",
    spot: [150, 180],
    greeting: "Dance the tango in the Paris of South America!",
    overview: "Incredible nightlife and fascinating architecture; stunning women and sultry tangos; huge steaks and first class football; Maradona and Evita....Life is a celebration in glamorous B.A.!",
    videos: [
      { title: "Overview", count: "1 clip", picture: "buenos-aires-caminito" },
      { title: "Food & Wine", count: "1 clip", picture: "steak" },
      { title: "Things to Do", count: "4 clips", picture: "buenos-aires-dome" }
    ],
    slideshow: { title: "Buenos Aires Slideshow", picture: "buenos-aires-sunset" },
    picture: "buenos-aires",
    ideas: [
      { title: "The Dollar Still Holds Power Here", text: "Here are a few destinations to stoke your wanderlust." },
      { title: "Best Places to Visit in November", text: "Check out the best places to visit in November." }
    ],
    slideshows: [
      { kind: "Budget Travel", title: "Dollar-Friendly Destinations", photos: "10 photos", picture: "buenos-aires-sunset" },
      { kind: "Bizarre Foods", title: "Buenos Aires", photos: "13 photos", picture: "buenos-aires-dome" }
    ],
    clips: {
      "": [
        { kind: "BUENOS AIRES GUIDEBOOK", title: "Sam tangos in Argentina", time: "02:33", picture: "buenos-aires-caminito" },
        { kind: "BUENOS AIRES GUIDEBOOK", title: "Sam visits Evita's grave", time: "01:42", picture: "buenos-aires-dome" },
        { kind: "BUENOS AIRES GUIDEBOOK", title: "Discover Buenos Aires", time: "02:41", picture: "buenos-aires-sunset" }
      ]
    },
    guides: [
      { by: "Andrew Zimmern's Guide to", place: "Buenos Aires", picture: "buenos-aires-caminito" }
    ]
  },
  "North_America/Canada/British_Columbia/Vancouver": {
    name: "Vancouver",
    spot: [71, 72],
    greeting: "If you're oot and aboot in BC, you must see Vancouver.",
    overview: "Lotusland: where mountains, ocean, rainforest and modern city life converge. With international shopping and culinary delights, this cosmopolitan paradise is a hip destination with one of the most seductive urban settings in the world.",
    videos: [
      { title: "Overview", count: "1 clip", picture: "vancouver-harbor" },
      { title: "Places to Stay", count: "1 clip", picture: "hotel" },
      { title: "Food & Wine", count: "1 clip", picture: "cocktail" },
      { title: "Things to Do", count: "6 clips", picture: "vancouver-maple" }
    ],
    picture: "vancouver",
    ideas: [],
    slideshows: [
      { kind: "Travel Tips", title: "2010 Hottest Destinations", photos: "10 photos", picture: "dubai-night" },
      { kind: "Road Trips and National Parks", title: "Best Urban Parks", photos: "9 photos", picture: "vancouver-maple" }
    ],
    clips: {
      "Recently Added": [
        { kind: "VANCOUVER GUIDEBOOK", title: "Enjoy Vancouver's islands", time: "02:14", picture: "vancouver-harbor" },
        { kind: "VANCOUVER GUIDEBOOK", title: "Explore Stanley Park", time: "02:00", picture: "vancouver-maple" }
      ],
      "Highest Rated": [
        { kind: "VANCOUVER GUIDEBOOK", title: "Vancouver's diverse neighborhoods", time: "02:37", picture: "vancouver-square" },
        { kind: "VANCOUVER GUIDEBOOK", title: "Explore Stanley Park", time: "02:00", picture: "vancouver-maple" }
      ],
      "Most Viewed": [
        { kind: "VANCOUVER GUIDEBOOK", title: "Explore Stanley Park", time: "02:00", picture: "vancouver-maple" },
        { kind: "VANCOUVER GUIDEBOOK", title: "Vancouver's cosmopolitan charm", time: "02:38", picture: "vancouver-towers" }
      ]
    },
    guides: [
      { by: "Samantha Brown's Guide to", place: "Vancouver Travel Guide", picture: "vancouver-towers" }
    ]
  },
  "Europe/Ireland/Dublin": {
    name: "Dublin",
    spot: [221, 75],
    greeting: "What good luck ... you've landed in Dublin!",
    overview: "With its magnificent Georgian architecture, a rich literary heritage and thriving economy, Dublin has become a fashionable and cosmopolitan destination, yet remains one of Europe's more intimate capital cities.",
    videos: [],
    picture: "dublin",
    ideas: [],
    slideshows: [],
    clips: {},
    guides: []
  },
  "Europe/Italy/Florence": {
    name: "Florence",
    spot: [243, 88],
    greeting: "Buon giorno! Welcome to the heart of Tuscany.",
    overview: "This is the city of \"rebirth\" and \"humanism\", the \"Flourishing city\". Florence's ideas of beauty through architecture have had a worldwide impact and the city has an impressive artistic legacy.",
    videos: [],
    picture: "florence",
    ideas: [],
    slideshows: [],
    clips: {},
    guides: []
  },
  "North_America/Canada/Ontario/Toronto": {
    name: "Toronto",
    spot: [125, 86],
    greeting: "Welcome to the Great White North. It's cold, but clean.",
    overview: "Multi-ethnic, multi-cultural, multi-national, multi-fun: once the \"Meeting Place\" for Amerindians, now Canada's largest metropolis, the country's business and cultural engine, and a great place to visit--welcome to Toronto!",
    videos: [],
    picture: "toronto",
    ideas: [],
    slideshows: [],
    clips: {},
    guides: []
  },
  "North_America/Canada/Quebec/Montreal": {
    name: "Montreal",
    spot: [133, 83],
    greeting: "Bonjour! Remember any of that high-school French?",
    overview: "Montreal, one of North America's most beautiful cities, is a glorious collision of cultures. Few cities in the world can lay claim to being as authentically multi-cultural as Montreal, the second largest French speaking city on the planet.",
    videos: [],
    picture: "montreal",
    ideas: [],
    slideshows: [],
    clips: {},
    guides: []
  },
  "North_America/United_States/Arizona/Sedona": {
    name: "Sedona",
    spot: [78, 96],
    greeting: "Welcome to Sedona! Explore the land of Red Rocks.",
    overview: "Dramatic upheavals and natural forces created incomparable rock formations in memorable fiery hues. Mesmerizing artists and visitors alike, this region has evolved from a rural town to a tourist haven.",
    videos: [],
    picture: "sedona",
    ideas: [],
    slideshows: [],
    clips: {},
    guides: []
  },
  "North_America/United_States/California/Los_Angeles": {
    name: "Los Angeles",
    spot: [69, 97],
    greeting: "The City of Angels is where the stars come out to shine.",
    overview: "La-La Land... Every nickname for LA describes a place where fantasy becomes reality. Schmooze with celebrities, shop Rodeo Drive or simply catch the sun at the beach. There's never a shortage of places to go or wishes to be granted in the City of Angels.",
    videos: [],
    picture: "los-angeles",
    ideas: [],
    slideshows: [],
    clips: {},
    guides: []
  },
  "North_America/United_States/District_Of_Columbia/Washington_Dc": {
    name: "Washington DC",
    spot: [126, 93],
    greeting: "I do solemnly swear that you'll love DC!",
    overview: "Welcome to the center of American democracy: a place of politics, scandals, and historic demonstrations. The city is designed to impress, and does, with the Smithsonian, the Pentagon, the monuments on the Mall, and even the cathedral-like Metro stations.",
    videos: [],
    picture: "washington",
    ideas: [],
    slideshows: [],
    clips: {},
    guides: []
  },
  "North_America/United_States/Florida/Orlando": {
    name: "Orlando",
    spot: [118, 106],
    greeting: "From theme parks to the Everglades, you'll love Orlando.",
    overview: "Welcome to Orlando, a topsy-turvy, Mad Hatter world, where ducks quack jokes, whales kiss, mice are nice, and elephants fly! Here life is carefree, ceaseless childhood, a journey out of reality and into your imagination....a magic kingdom indeed.",
    videos: [],
    picture: "orlando",
    ideas: [],
    slideshows: [],
    clips: {},
    guides: []
  },
  "North_America/United_States/Georgia/Atlanta": {
    name: "Atlanta",
    spot: [115, 99],
    greeting: "Welcome to Hotlanta, Georgia's hoppin' capital city.",
    overview: "The capital of the New South, birthplace of the Civil Rights movement, Coca-Cola and CNN. Set in the rolling foothills of North Georgia, Atlanta's dramatic skyline and tree-lined neighborhoods are a far cry from the days of Scarlett and Rhett.",
    videos: [],
    picture: "atlanta",
    ideas: [],
    slideshows: [],
    clips: {},
    guides: []
  },
  "North_America/United_States/Tennessee/Knoxville": {
    name: "Knoxville",
    spot: [116, 96],
    greeting: "",
    overview: "",
    videos: [],
    picture: "tennessee",
    ideas: [],
    slideshows: guides[0].slideshows,
    clips: { "Recently Added": guides[0].clips },
    guides: [{ by: "Adam's Guide to", place: "Knoxville", picture: "tennessee", path: guides[0].path }]
  },
  "North_America/United_States/Nevada/Las_Vegas": {
    name: "Las Vegas",
    spot: [74, 94],
    greeting: "Welcome to Sin City, where a wild time is a safe bet.",
    overview: "Las Vegas--the city of dreams--a 24-hour town, open 7 days a week. Come, sample the finest of dining choices, indoor and outdoor recreation, non-stop gambling and shows befitting the name, \"entertainment capital of the world.\"",
    videos: [],
    picture: "las-vegas",
    ideas: [],
    slideshows: [],
    clips: {},
    guides: []
  },
  "South_America/Peru/Cusco": {
    name: "Cusco",
    spot: [128, 155],
    greeting: "Bienvenido! Cusco is an enchanting city in the clouds.",
    overview: "Cusco, ancient capital of the Incas, takes you back to the past. Its cultural richness continues to charm visitors, making it one of the most popular tourist destinations in the world.",
    videos: [],
    picture: "cusco",
    ideas: [],
    slideshows: [],
    clips: {},
    guides: []
  }
}
