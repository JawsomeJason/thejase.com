import { SHEET } from './sheet.js'

const at = (row, col) => `data-row="${row}" data-col="${col}" style="grid-area: ${row + 2} / ${col + 2}"`
const heading = (role, row, col, text) => `<div class="heading" role="${role}" ${at(row, col)}>${text}</div>`
const line = (cells, row) => `<div role="row">${heading('rowheader', row, -1, row + 1)}${cells.map((cell, col) => `<div role="gridcell" id="c${row}-${col}" ${at(row, col)} aria-selected="true">${cell}</div>`).join('')}</div>`
const letters = [...'ABCDE'].map((letter, col) => heading('columnheader', -1, col, letter)).join('')

export const page = `<div class="paste-cells" style="--tall: 1000px"><template shadowrootmode="open">
<div class="computer">
<div class="desk">
<section class="window sheet" aria-label="Spreadsheet">
  <div class="bar"><b id="name">Untitled spreadsheet</b><span id="saved">Not saved</span></div>
  <div class="tools">
    <div class="menu"><button type="button" id="file" aria-expanded="false" aria-controls="file-menu">File</button><div id="file-menu" hidden><button type="button" id="save-as">Save as…</button></div></div>
    <button type="button" id="all">Select all</button><button type="button" id="copy">Copy</button>
    <span id="told" role="status"></span>
  </div>
  <div class="cells" id="cells" role="grid" tabindex="0" aria-label="Cells" aria-multiselectable="true">
    <div role="row">${heading('columnheader', -1, -1, '<span class="unseen">All cells</span>')}${letters}</div>
    ${SHEET.map(line).join('\n    ')}
    <div class="range"></div><div class="copied" hidden></div>
  </div>
</section>
<section class="window upload" aria-labelledby="title">
  <div class="top"><h2 id="title">Add claims</h2><button type="button" id="again" hidden>Start again</button></div>
  <div class="area" id="area">
    <textarea id="target" inputmode="none" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Upload area. Paste cells here."></textarea>
    <div class="way">
      <div class="said" id="said" role="status"><b>Paste cells here</b><p>Copy the rows in the spreadsheet, then paste them here.</p></div>
      <button type="button" class="main" id="paste">Paste</button>
    </div>
    <div class="or">or</div>
    <div class="way file">
      <p id="chosen">Upload a file from your computer.</p>
      <div class="press"><button type="button" id="choose">Choose a file</button><button type="button" class="main" id="upload" hidden>Upload</button></div>
    </div>
  </div>
</section>
</div>
<div class="window system" id="saver" role="dialog" aria-modal="true" aria-labelledby="saver-title" hidden><form>
  <h3 id="saver-title">Save as</h3>
  <div class="fields"><label for="save-name">Name</label><input id="save-name" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"><label for="save-where">Where</label><select id="save-where"><option>Desktop<option>Documents<option>Downloads</select></div>
  <div class="press"><button type="button" data-cancel>Cancel</button><button type="submit" class="go" id="save">Save</button></div>
</form></div>
<div class="window system" id="opener" role="dialog" aria-modal="true" aria-labelledby="opener-title" hidden><form>
  <h3 id="opener-title">Open</h3>
  <div class="disk"><div class="folders" role="group" aria-label="Folders"><button type="button" data-folder="Desktop">Desktop</button><button type="button" data-folder="Documents">Documents</button><button type="button" data-folder="Downloads">Downloads</button></div><fieldset id="files"></fieldset></div>
  <div class="press"><button type="button" data-cancel>Cancel</button><button type="submit" class="go" id="open" disabled>Open</button></div>
</form></div>
</div>
</template></div>`
