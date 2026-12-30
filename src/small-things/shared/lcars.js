const SAVED = "lcars-panel";
const saved = () => {
  try {
    const state = JSON.parse(sessionStorage.getItem(SAVED));
    return state.lists.every(Array.isArray) && Array.isArray(state.finished) ? state : null;
  } catch {
    return null;
  }
};

for (const panel of document.querySelectorAll(".lcars-panel")) {
  const title = panel.querySelector(".lcars-title");
  const routines = [...panel.querySelectorAll("[type=radio]")];
  const lists = [...panel.querySelectorAll(".lcars-lines")];
  const status = panel.querySelector("output");
  const undo = Object.assign(document.createElement("button"), { type: "button", className: "lcars-code", textContent: "Undo" });
  let finished = lists.map(() => 0);
  let deleted;
  let isPressed = false;

  const textOf = (line) => line.querySelector("[type=text]");
  const boxOf = (line) => line.querySelector("[type=checkbox]");
  const isWritten = (line) => textOf(line).value.trim() !== "";
  const written = (list) => [...list.children].filter(isWritten);
  const left = (list) => written(list).filter((line) => !boxOf(line).checked).length;
  const nameOf = (list) => list.getAttribute("aria-label");

  const write = (text = "", done = false) => {
    const line = document.createElement("li");
    line.innerHTML = '<input type="checkbox"><input type="text" autocomplete="off"><button class="lcars-code" type="button">Del</button>';
    textOf(line).value = text;
    boxOf(line).checked = done;
    return line;
  };
  const focusInList = (line, field) => {
    const { offsetTop: top, offsetHeight: height, parentElement: list } = line;
    field.focus({ preventScroll: true });
    list.scrollTop = Math.min(top, Math.max(list.scrollTop, top + height - list.clientHeight));
  };
  const focus = (line, at = textOf(line).value.length) => {
    focusInList(line, textOf(line));
    textOf(line).setSelectionRange(at, at);
  };

  const save = () => {
    const state = {
      title: title.value,
      routine: routines.findIndex(({ checked }) => checked),
      lists: lists.map((list) => written(list).map((line) => [textOf(line).value, boxOf(line).checked])),
      finished,
    };
    try {
      sessionStorage.setItem(SAVED, JSON.stringify(state));
    } catch {}
  };

  const keepAnEmptyLastLine = (list) => {
    if (!list.lastElementChild || isWritten(list.lastElementChild)) list.append(write());
  };
  const settle = (list) => {
    keepAnEmptyLastLine(list);
    for (const [i, line] of [...list.children].entries()) {
      const text = textOf(line).value.trim();
      textOf(line).setAttribute("aria-label", `Line ${i + 1}`);
      boxOf(line).disabled = !text;
      boxOf(line).setAttribute("aria-label", text || "New line");
      line.querySelector("button").setAttribute("aria-label", `Del ${text}`.trim());
      line.querySelector("button").disabled = !text;
    }
    undo.disabled = !deleted;
    const label = list.previousElementSibling, number = label.querySelector("b");
    label.querySelector("input").setAttribute("aria-label", `${nameOf(list)}, ${left(list)} left`);
    if (number) number.textContent = `-${String(left(list)).padStart(2, "0")}`;
    save();
  };

  const remove = (line) => {
    const list = line.parentElement;
    const text = line.dataset.textForUndo;
    if (text) deleted = { list, at: [...list.children].indexOf(line), text, done: line.dataset.doneForUndo === "true" };
    line.remove();
    settle(list);
    if (text) status.textContent = `${text} deleted. ${left(list)} left.`;
  };

  const bringBack = () => {
    const { list, at, text, done } = deleted;
    const line = write(text, done);
    (list.children[at] ?? list.lastElementChild).before(line);
    deleted = undefined;
    settle(list);
    focus(line);
    status.textContent = `${text} is back. ${left(list)} left.`;
  };

  const finish = (list) => {
    const at = lists.indexOf(list);
    const lines = written(list).length;
    if (left(list) || finished[at] >= lines) return;
    finished[at] = lines;
    const next = (title.value || title.placeholder).replace(/\d+(?=\D*$)/, (number) => String(Number(number) + 1).padStart(number.length, "0"));
    title.value = next;
    panel.dataset.ends = "";
    setTimeout(() => delete panel.dataset.ends, 1400);
    status.textContent = `${nameOf(list)} done. ${next}.`;
    save();
  };

  panel.querySelector("fieldset").append(undo);
  const state = saved();
  if (state) {
    title.value = state.title ?? "";
    if (routines[state.routine]) routines[state.routine].checked = true;
    finished = state.finished;
  }
  lists.forEach((list, at) => {
    const lines = state?.lists[at] ?? [...list.children].map((line) => [textOf(line).value, boxOf(line).checked]);
    list.replaceChildren(...lines.map(([text, done]) => write(text, done)));
    settle(list);
  });

  panel.addEventListener("input", ({ target }) => {
    const list = target.closest(".lcars-lines");
    deleted = undefined;
    undo.disabled = true;
    if (!list) return save();
    const line = target.closest("li");
    if (!isWritten(line)) boxOf(line).checked = false;
    settle(list);
    if (target.type === "checkbox" && target.checked) finish(list);
  });

  panel.addEventListener("click", ({ target }) => {
    if (target === undo) {
      bringBack();
    } else if (target.matches(".lcars-lines button")) {
      const line = target.closest("li");
      line.dataset.textForUndo = textOf(line).value;
      line.dataset.doneForUndo = boxOf(line).checked;
      const near = isWritten(line.nextElementSibling) ? line.nextElementSibling : (line.previousElementSibling ?? line.nextElementSibling);
      remove(line);
      focusInList(near, boxOf(near).disabled ? textOf(near) : boxOf(near));
    }
  });

  panel.addEventListener("keydown", (event) => {
    const { target, key } = event;
    if (deleted && key.toLowerCase() === "z" && (event.metaKey || event.ctrlKey) && !event.shiftKey) {
      event.preventDefault();
      return bringBack();
    }
    const line = target.closest(".lcars-lines li");
    if (!line || target.type !== "text" || event.isComposing || event.keyCode === 229) return;
    const { previousElementSibling: above, nextElementSibling: below } = line;
    const start = target.selectionStart;
    if (key === "Enter") {
      event.preventDefault();
      if (!isWritten(line)) return;
      if (!target.selectionEnd) {
        const empty = write();
        line.before(empty);
        settle(line.parentElement);
        return focus(empty);
      }
      const rest = target.value.slice(target.selectionEnd);
      const next = !rest && below && !isWritten(below) ? below : write(rest);
      target.value = target.value.slice(0, start);
      line.after(next);
      settle(line.parentElement);
      focus(next, 0);
    } else if (key === "Backspace" && !target.value && above) {
      event.preventDefault();
      if (below) remove(line);
      focus(above);
    } else if (key === "Backspace" && !target.selectionEnd && above) {
      event.preventDefault();
      const at = textOf(above).value.length;
      textOf(above).value += target.value;
      line.remove();
      deleted = undefined;
      settle(above.parentElement);
      focus(above, at);
    } else if (key === "ArrowUp" && above && !event.shiftKey) {
      event.preventDefault();
      focus(above, start);
    } else if (key === "ArrowDown" && below && !event.shiftKey) {
      event.preventDefault();
      focus(below, start);
    }
  });

  panel.addEventListener("focusin", ({ target }) => {
    const line = target.closest(".lcars-lines li");
    if (!line || !isWritten(line)) return;
    line.dataset.textForUndo = textOf(line).value;
    line.dataset.doneForUndo = boxOf(line).checked;
  });

  addEventListener("pointerdown", () => { isPressed = true; }, true);
  for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => setTimeout(() => { isPressed = false; }), true);
  panel.addEventListener("focusout", ({ target }) => {
    const line = target.closest(".lcars-lines li");
    if (!line) return;
    target.scrollLeft = 0;
    const removeEmptyLineAfterPress = () => {
      if (isPressed) return setTimeout(removeEmptyLineAfterPress, 50);
      if (line.isConnected && line.nextElementSibling && !line.contains(document.activeElement) && !isWritten(line)) remove(line);
    };
    setTimeout(removeEmptyLineAfterPress);
  });
}
