/* The form posts by itself without this script. With it, the answer stands beside the words, and nothing typed is lost. */
addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector(".ask");
  const answer = form.querySelector("[role=status]");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const body = new URLSearchParams(new FormData(form));
    const isSent = await fetch(form.action, { method: "POST", headers: { accept: "application/json" }, body }).then(({ ok }) => ok, () => false);
    answer.replaceChildren(isSent ? answer.dataset.sent : form.querySelector("template").content.cloneNode(true));
    if (isSent) form.dispatchEvent(new Event("sent"));
  });

  if (form.matches(".tile")) return;
  const given = new URLSearchParams(location.search);
  for (const field of form.elements) if (field.name && given.has(field.name)) field.value = given.get(field.name);
  form.addEventListener("sent", () => form.reset());
});
