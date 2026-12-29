// A link such as mailto: does not navigate. The browser hands it to the system, which opens another app on the desk of whoever sits there.
export function keepFromOtherApps() {
  if (window.__keptFromOtherApps) return;
  const kept = (window.__keptFromOtherApps = []);
  const STAYS = /^(https?|about|blob|data|javascript):$/;
  const schemeOf = (address) => {
    try {
      return new URL(address, document.baseURI).protocol;
    } catch {
      return "about:";
    }
  };
  const leaves = (address) => {
    const scheme = schemeOf(address);
    return STAYS.test(scheme) ? null : scheme;
  };
  const stop = (event, address) => {
    const scheme = leaves(address);
    if (!scheme) return;
    event.preventDefault();
    kept.push({ type: event.type, scheme });
  };
  // Enter on a link arrives here as a click.
  for (const type of ["click", "auxclick"]) addEventListener(type, (event) => {
    const link = event.composedPath().find((el) => el.localName === "a" || el.localName === "area");
    const address = link?.href?.baseVal ?? link?.href;
    if (address) stop(event, address);
  }, true);
  addEventListener("submit", (event) => stop(event, event.submitter?.getAttribute("formaction") ?? event.target.getAttribute("action") ?? ""), true);
  window.navigation?.addEventListener("navigate", (event) => event.cancelable && stop(event, event.destination.url));
  const open = window.open;
  window.open = function (address = "", ...rest) {
    const scheme = leaves(address);
    if (!scheme) return open.call(this, address, ...rest);
    kept.push({ type: "open", scheme });
    return null;
  };
}
