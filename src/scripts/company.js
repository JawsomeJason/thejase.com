(() => {
  /* A piece runs while half of it, or half of the window, is in view. */
  const watch = () => {
    const seen = new Map();
    const lateSlide = (slot) => [...slot.querySelector(".old-site")?.shadowRoot?.querySelectorAll(".film img") ?? []].find((picture) => !picture.complete);
    const look = () => {
      for (const [slot, visible] of seen) {
        const late = lateSlide(slot);
        for (const end of ["load", "error"]) late?.addEventListener(end, look, { once: true });
        const isReady = slot.matches(".old") ? !late : "ready" in slot.firstElementChild.dataset;
        slot.firstElementChild.classList.toggle("run", isReady && visible && !document.hidden);
      }
    };
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, intersectionRatio, intersectionRect } of entries) {
        seen.set(target, intersectionRatio >= 0.5 || intersectionRect.height >= innerHeight / 2);
        if (!isIntersecting) target.firstElementChild.classList.remove("used");
      }
      look();
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6] });
    for (const slot of document.querySelectorAll("[data-slot]")) observer.observe(slot);
    /* A page that the browser keeps comes back as it was left. */
    addEventListener("pagehide", () => { for (const slot of seen.keys()) slot.firstElementChild.classList.remove("used"); });
    document.addEventListener("visibilitychange", look);
    document.addEventListener("exhibit", look);
    const PASSING_KEYS = ["Tab", "Shift", "Control", "Alt", "Meta"];
    /* Until somebody uses a piece, the wheel and the finger move the page. */
    for (const kind of ["pointerup", "click", "keydown"]) document.addEventListener(kind, ({ target, key, isTrusted }) => {
      if (isTrusted && !PASSING_KEYS.includes(key)) target.closest?.("[data-slot]")?.firstElementChild.classList.add("used");
    }, true);
  };

  /* What Tab brings the focus to comes out from under the header and the foot of its frame. The browser does not know that they lie over the window. */
  const GAP = 8;
  const bringOut = () => {
    let target = document.activeElement;
    const frame = target?.closest(".frame");
    while (target?.shadowRoot?.activeElement) target = target.shadowRoot.activeElement;
    if (!frame || target === document.activeElement) return;
    target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    const box = target.getBoundingClientRect();
    const over = [document.querySelector("body > .page-header"), frame.querySelector(".edge").lastElementChild].filter(Boolean);
    const top = Math.max(...over.map((part) => part.getBoundingClientRect().bottom)) + GAP;
    const bottom = Math.min(frame.querySelector(".play")?.getBoundingClientRect().top ?? innerHeight, innerHeight) - GAP;
    const under = box.bottom - bottom;
    scrollBy({ top: under > 0 ? Math.min(under, box.top - top) : Math.min(0, box.top - top), behavior: "instant" });
  };
  addEventListener("keyup", ({ key }) => key === "Tab" && bringOut());

  /* The six brands over their window. The piece shows a brand, the tabs say which one. */
  addEventListener("exhibit", ({ target, detail: { brands, show } }) => {
    const list = target.closest(".frame").querySelector(".brands");
    if (list && show) setTabs(list, brands, show);
  });
  const setTabs = (list, brands, show) => {
      const tabs = [...list.children];
      const choose = (tab, isAsked = true) => {
        for (const each of tabs) {
          each.setAttribute("aria-selected", each === tab);
          each.tabIndex = each === tab ? 0 : -1;
        }
        if (isAsked) show(tab.dataset.show);
      };
      choose(tabs.find(({ dataset }) => dataset.show === brands.find(({ first }) => first)?.id) ?? tabs[0], false);
      list.addEventListener("click", ({ target }) => target.closest("[data-show]") && choose(target.closest("[data-show]")));
      list.addEventListener("keydown", (event) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = tabs.at((tabs.indexOf(document.activeElement) + step) % tabs.length);
        next.focus();
        choose(next);
      });
  };

  let arriving = Promise.resolve();
  addEventListener("pagereveal", ({ viewTransition }) => {
    if (viewTransition) arriving = viewTransition.finished.catch(() => {});
  });
  addEventListener("DOMContentLoaded", async () => {
    await new Promise(whenShown);
    await new Promise(requestAnimationFrame);
    await arriving;
    watch();
  });
})();
