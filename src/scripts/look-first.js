{
  const put = () => {
    const css = sessionStorage.getItem("look");
    let sheet = document.getElementById("look");
    if (!css) return sheet?.remove();
    if (!sheet) document.head.append(sheet = Object.assign(document.createElement("style"), { id: "look" }));
    if (sheet.textContent !== css) { sheet.textContent = css; dispatchEvent(new Event("look")); }
  };
  put();
  addEventListener("pagereveal", put);
  addEventListener("pageshow", put);
  const hasEarlierName = /--thejase-(?:parallax-reach|foiled-shine)/.test(sessionStorage.getItem("look"));
  if (hasEarlierName || location.search.includes("look=")) document.head.append(Object.assign(document.createElement("script"), { type: "module", src: "/look.js", blocking: "render" }));
}
