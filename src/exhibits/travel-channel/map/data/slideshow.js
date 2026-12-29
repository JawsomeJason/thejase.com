export const PLACE = "Europe/France/Paris";
export const FIRST = `${PLACE}/Slideshow_Paris_Slideshow`;

export const captions = [
  "A photographer gets a close-up of the Eiffel Tower.",
  "Explore the Pantheon where the remains of several historic figures reside, including Marie Curie.",
  "Visitors walk into the Royal Palace to explore the Ministry of Culture and over 6 million books, documents and maps.",
  "A statue in the forefront of Hotel DeVille, the building that houses Paris’ city hall administration.",
  "Thousands of tourists and art aficionados flock to the Louvre every day to view its world-famous art collection.",
  "Check out the birthplace of the can-can dance at the Moulin Rouge, located in Pigalle, Paris’ red-light district.",
  "Cafés are popular spots to sip coffee and eat croissants while watching people pass by.",
  "Visit Paris’ Museum of Fine Arts at the Petit Palais.",
  "Photographer captures street graffiti in Paris.",
  "A gargoyle on the façade of Notre Dame gets a bird’s-eye view of the city.",
];

const LAST = `${FIRST}?slidevalue=lastslide`;
const addressOf = (number) => (number === 1 ? FIRST : number > captions.length ? LAST : `${FIRST}?slidevalue=${number}`);

export const slides = Array.from({ length: captions.length + 1 }, (_, i) => addressOf(i + 1));
export const trailOfSlides = [
  { name: "Europe", path: "Europe" }, { name: "France" }, { name: "Paris", path: PLACE }, { name: "Photos" },
];
