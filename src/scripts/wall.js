(() => {
  /* Firefox does not scroll to what already peeks in. */
  addEventListener("keyup", ({ key }) => {
    if (key === "Tab") document.activeElement.closest(".tile")?.scrollIntoView({ block: "nearest" });
  });
})();
