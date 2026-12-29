export function drawShields(page) {
  for (const list of page.querySelectorAll(".ratings")) {
    for (const value of list.querySelectorAll("span")) {
      value.title = value.textContent
      value.style.setProperty("--_rating", value.textContent)
    }
    list.classList.add("ready")
  }
}
