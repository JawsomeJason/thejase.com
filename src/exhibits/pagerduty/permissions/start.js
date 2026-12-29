const host = document.querySelector(".role-rules");

(() => {
  const root = host.shadowRoot.querySelector("[data-rules]");
  const RULES = ["acknowledge", "schedules", "users"];
  const book = {
    manager: { acknowledge: true, schedules: true, users: true },
    responder: { acknowledge: true, schedules: false, users: false },
    observer: { acknowledge: false, schedules: false, users: false },
  };
  const said = root.querySelector("[data-rules-said]");
  const wires = root.querySelector(".wires");
  const answers = { acknowledge: "200 OK", schedules: "200 OK", users: "201 Created" };
  const things = { acknowledge: "acknowledge incidents", schedules: "edit schedules", users: "add users" };
  let role = "manager";
  let quiet = false;

  const readers = [
    (can) => { for (const rule of RULES) root.querySelector(`.web-app [data-do="${rule}"]`).disabled = !can[rule]; },
    (can) => { for (const rule of RULES) root.querySelector(`.phone-app [data-do="${rule}"]`).disabled = !can[rule]; },
    (can) => {
      for (const rule of RULES) {
        const answer = root.querySelector(`[data-line="${rule}"] b`);
        answer.textContent = can[rule] ? answers[rule] : "403 Forbidden";
        answer.classList.toggle("no", !can[rule]);
      }
    },
  ];
  const show = () => {
    const can = book[role];
    const name = role[0].toUpperCase() + role.slice(1);
    for (const word of root.querySelectorAll("[data-role-word]")) word.textContent = role;
    for (const button of root.querySelectorAll("[data-rule]")) {
      button.setAttribute("aria-checked", can[button.dataset.rule]);
      button.setAttribute("aria-label", `${name} can ${things[button.dataset.rule]}`);
      const article = button.previousElementSibling.firstChild;
      article.textContent = role === "observer" ? "An " : "A ";
    }
    for (const read of readers) read(can);
  };
  const run = (stop) => {
    wires.classList.remove("run", "stop");
    wires.getBoundingClientRect();
    wires.classList.add("run");
    wires.classList.toggle("stop", stop);
  };
  const hit = (rule) => {
    const line = root.querySelector(`[data-line="${rule}"]`);
    line.classList.add("hit");
    setTimeout(() => line.classList.remove("hit"), 260);
  };

  root.addEventListener("change", ({ target }) => {
    if (target.name !== "role") return;
    role = target.value;
    run(false);
    show();
  });
  root.addEventListener("click", ({ target }) => {
    const rule = target.closest("[data-rule]")?.dataset.rule;
    if (rule) {
      const can = (book[role][rule] = !book[role][rule]);
      run(!can);
      show();
      hit(rule);
      if (!quiet) said.textContent = `Web app, mobile apps and API: ${role}s ${can ? "can" : "can\u2019t"} ${things[rule]}.`;
      return;
    }
    const act = target.closest("[data-do]")?.dataset.do;
    if (!act) return;
    hit(act);
    if (act !== "acknowledge") return;
    const words = root.querySelectorAll("[data-state-word]");
    const now = words[0].textContent === "Triggered" ? "Acknowledged" : "Triggered";
    for (const word of words) {
      word.textContent = now;
      word.classList.toggle("done", now === "Acknowledged");
    }
  });
  addEventListener("pageshow", () => {
    role = root.querySelector("[name=role]:checked").value;
    show();
  });
  show();

  const start = structuredClone(book);
  host.story = {
    words: "Pick a role",
    begin: "[name=role]:checked",
    steps: [
      { name: "Manager", wait: 2200 },
      { name: "Responder", press: '[value="responder"]', wait: 2400 },
      { name: "Let them add users", press: '[data-rule="users"]', wait: 2000 },
    ],
    reset() {
      Object.assign(book, structuredClone(start));
      role = "manager";
      root.querySelector('[value="manager"]').checked = true;
      wires.classList.remove("run", "stop");
      for (const word of root.querySelectorAll("[data-state-word]")) {
        word.textContent = "Triggered";
        word.classList.remove("done");
      }
      said.textContent = "";
      show();
    },
    quiet(on) { quiet = on; },
  };
})();

export {};
