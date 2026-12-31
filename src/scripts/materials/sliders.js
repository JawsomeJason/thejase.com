const form = document.querySelector(".trial form"), tile = document.querySelector(".trial .tile"), line = form.querySelector(".line code");
/* The height is seen best while the tile rests. All other options show while it is open. */
const AT_REST = "--thejase-elevation-high";
const optionOf = (slider) => slider.closest("[data-option]").dataset.option;

/** The lamp hangs over the whole page, so its options go on the root. */
const placeOf = (option) => (option.startsWith("--thejase-lamp-") ? document.documentElement : tile);

const show = (slider) => {
  slider.closest("label").querySelector("output").value = slider.value;
  line.textContent = `${optionOf(slider)}: ${slider.value};`;
};
form.addEventListener("input", ({ target }) => {
  const option = optionOf(target), place = placeOf(option);
  place.style.setProperty(option, target.value);
  if (place !== tile || option === AT_REST) dispatchEvent(new Event("look"));   // the lamp reads its options again
  tile.classList.toggle("held", place === tile && option !== AT_REST);
  show(target);
});
form.querySelector(".resets").addEventListener("click", () => {
  form.reset();
  const sliders = [...form.querySelectorAll("input")];
  for (const slider of sliders) placeOf(optionOf(slider)).style.removeProperty(optionOf(slider));
  dispatchEvent(new Event("look"));
  sliders.reverse().forEach(show);
  tile.classList.remove("held");
});
form.querySelector(".copies").addEventListener("click", () => navigator.clipboard?.writeText(line.textContent));
