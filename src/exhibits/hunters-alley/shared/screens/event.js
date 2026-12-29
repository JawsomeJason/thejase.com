import { tile } from "../components/tile.js";
import { picture, things } from "../data/things.js";
import { EVENT } from "../data/words.js";

const EARLY = 5;
const QUOTE_AFTER = 16;

const BESIDE_THE_OPENING = { size: "over wide", column: 10 };
const BLOCK = [
  { size: "beside", column: 1 },
  { size: "beside turned", column: 1 },
  { size: "over", column: 7 },
  { size: "over", column: 10 },
  { size: "over", column: 1 },
  { size: "large", column: 4 },
  { size: "over", column: 10 },
  { size: "over", column: 1 },
  { size: "beside wide", column: 4 },
  { size: "over", column: 10 },
  { size: "beside", column: 1 },
  { size: "beside turned", column: 1 },
  { size: "over", column: 7 },
  { size: "over", column: 10 },
  { size: "large", column: 1 },
  { size: "quote", column: 7 },
  { size: "beside wide", column: 7 },
];
const LAST_OF_TWO = { size: "beside", column: 7 };

function placeOf(cell, count) {
  if (cell === 0) return BESIDE_THE_OPENING;
  const inBlock = (cell - 1) % BLOCK.length;
  const endsEarly = cell === count - 1 && inBlock % 10 === 1;
  return endsEarly ? LAST_OF_TWO : BLOCK[inBlock];
}

export function eventScreen(loved = new Set(), early = EARLY) {
  const cells = things.toSpliced(QUOTE_AFTER, 0, "quote");
  const drawn = cells.map((cell, at) => {
    const { size, column } = placeOf(at, cells.length);
    return cell === "quote"
      ? `<li class="${size}" style="--_column: ${column}">${EVENT.quote}</li>`
      : tile(cell, { size, column, isLoved: loved.has(cell.id), isEarly: at < early });
  });
  return `<ol class="event">
<li class="opening"><img src="${picture("shelves")}" alt="Shelves of old glass and pottery, sorted from red to blue"><div class="opening-card"><p>${EVENT.kind}</p><h2>${EVENT.title}</h2><p>${EVENT.text}</p></div></li>
${drawn.join("\n")}
</ol>`;
}
