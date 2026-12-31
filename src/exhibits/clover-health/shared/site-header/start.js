export const startHeader = (root) => {
  const inRow = () => getComputedStyle(root.querySelector(".menu > summary")).display === "none";
  const close = (details) => {
    const hadFocus = details.contains(root.activeElement);
    details.open = false;
    if (hadFocus) details.querySelector("summary").focus();
  };
  const openGroup = () => root.querySelector("details[name=site-header][open]");

  let under = null;
  const hover = (group) => {
    if (group === under) return;
    if (under && !under.querySelector("ul :focus-visible")) under.open = false;
    under = group;
    if (group) group.open = true;
  };
  root.addEventListener("pointerover", ({ target, pointerType }) => {
    if (pointerType === "mouse") hover(inRow() ? target.closest(".group") : null);
  });
  root.host.addEventListener("pointerleave", () => hover(null));

  root.addEventListener("click", (event) => {
    const link = event.target.closest(".site-header a");
    if (!link) return;
    event.preventDefault();
    if (link.dataset.page) for (const details of root.querySelectorAll(".site-header details[open]")) close(details);
  });
  document.addEventListener("click", (event) => {
    const open = openGroup();
    if (open && !event.composedPath().includes(open)) open.open = false;
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const open = openGroup() ?? root.querySelector(".menu[open]");
    if (open) close(open);
  });
  root.addEventListener("keydown", (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const group = step && event.target.closest("details[name=site-header]");
    if (!group) return;
    event.preventDefault();
    group.open = true;
    const links = [...group.querySelectorAll("a")];
    const next = links.indexOf(event.target) + step;
    links[Math.min(Math.max(next, 0), links.length - 1)].focus();
  });
};
