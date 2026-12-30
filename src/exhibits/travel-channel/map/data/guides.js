const CLIPS = [
  { kind: "MAN V. FOOD", title: "Adam's El Gigante challenge", time: "02:19", picture: "sandwich", about: "After his Knoxville challenge, Adam Richman takes a few questions." },
  { kind: "MAN V. FOOD", title: "A perfect prime rib", time: "01:02", picture: "steak", about: "Adam visits Ye Olde Steakhouse in Knoxville, TN, for tender, juicy prime rib." }
];

const SLIDESHOWS = [{ kind: "Man v. Food", title: "Knoxville Photos", photos: "9 photos", picture: "burger" }];

const FOLDER = "TV_Shows/Man_V_Food/Episodes_Travel_Guides";

export const guides = [
  {
    path: `${FOLDER}/ci.Knoxville.map`,
    episode: `${FOLDER}/Knoxville`,
    show: "Man v. Food",
    name: "Knoxville",
    title: "Adam's Guide to Knoxville",
    airs: "Catch this episode Wednesday, Oct 13, at 9 E/P",
    about: "Adam Richman travels to Knoxville, TN, for the Gigante Burrito Challenge at Sweet P's BBQ.",
    city: "North_America/United_States/Tennessee/Knoxville",
    state: "Tennessee",
    places: {
      Restaurants: [
        { name: "Ye Olde Steakhouse", about: "Adam Richman goes to Ye Olde Steakhouse, a family-owned restaurant since 1968, where they cut your steak as big as you want.", address: "6838 Chapman Hwy, Knoxville, TN 37920" },
        { name: "Sweet P’s BBQ", about: "Adam visits Sweet P’s BBQ to see if he can be the first person to finish the Gigante Burrito, a 4-lb. burrito stuffed with chopped pork, barbecue beans, coleslaw and more, plus a half -pound of mac and cheese and a half -pound of banana pudding.", address: "3725 Maryville Pike, Knoxville, TN 37920" },
        { name: "Dixson Bar-B-Q", about: "For over 30 years, Dixson’s has been serving up The Pigburger: juicy pork patties topped with grilled onions and Dixson’s legendary homemade hot sauce.", address: "1201 E. Magnolia Ave, Knoxville, TN 37917" }
      ],
      Activities: [
        { name: "Volunteer Landing", about: "Adam visits Volunteer Landing Park to prepare for The Gigante Burrito challenge.", address: "956 Volunteer Landing Lane, Knoxville, TN 37915" },
        { name: "University of Tennessee", about: "Adam tours the University of Tennessee. He checks out the football stadium and Ayres Hall as well as other parts of the campus.", address: "1115 Volunteer Blvd, Knoxville, TN 37916" },
        { name: "World's Fair Park & Festival Center", about: "One of the most popular places to check out in Knoxville is The World’s Fair Park.", address: "913 Clinch Ave SW, Knoxville, TN 37916" },
        { name: "Fort Dickerson Park", about: "Adam continues to prepare for his challenge by heading out to explore the wild frontier at Fort Dickerson Park.", address: "3000 Fort Dickerson Rd, Knoxville, TN 37920" }
      ],
      Accommodations: [
        { name: "Crowne Plaza", address: "401 W. Summit Hill Dr, Knoxville, TN 37902" }
      ]
    },
    clips: CLIPS,
    slideshows: SLIDESHOWS
  }
];
