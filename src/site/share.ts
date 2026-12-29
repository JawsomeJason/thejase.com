import mark from "../data/share-picture.json";
import deck from "../content/deck.json";
import labels from "../content/labels.json";

/** The picture of a shared link. Platforms keep a picture by its address, so a new drawing gets a new one. */
export const SHARE_PICTURE = { address: `/share.jpg?v=${mark.image}`, width: `${mark.width}`, height: `${mark.height}`, alt: `${labels.name}, ${labels.jobTitle}: “${deck.home.opening.line}” ${labels.shareTiles}` };
