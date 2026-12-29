const COLUMNS = 12;

export const gridLines = () =>
  `<ol class="grid-lines" aria-hidden="true"><li><b>1</b></li>${Array.from({ length: COLUMNS }, (_, at) => `<li><b>${at + 2}</b></li>`).join("")}</ol>`;
