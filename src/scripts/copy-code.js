for (const button of document.querySelectorAll("[data-copied]")) {
  const label = button.lastElementChild;
  const words = label.textContent;
  let changesBack;
  button.addEventListener("click", async () => {
    const said = await navigator.clipboard.writeText(button.closest(".code, section").querySelector("pre").textContent).then(() => "copied", () => "notCopied");
    label.textContent = button.dataset[said];
    clearTimeout(changesBack);
    changesBack = setTimeout(() => { label.textContent = words; }, 1600);
  });
}
