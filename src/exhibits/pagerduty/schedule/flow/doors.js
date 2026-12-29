import { setInvited } from "../data/people.js";
import { go } from "./edit.js";
import { host, start, state } from "./state.js";
import { show } from "./show.js";


host.screens = {
  id: "schedule",
  names: ["new", "list"],
  now: () => (state.screen === "list" ? "list" : "new"),
  show(name) {
    if (name === host.screens.now()) return;
    go(name === "list" ? { screen: "list" } : start());
  },
};

document.addEventListener("pagerduty:invited", ({ detail }) => {
  setInvited(detail);
  show();
});
