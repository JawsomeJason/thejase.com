export const frame = ({ root, icons, top, view, look = '' }, sheet) => `<div class="${root}"><template shadowrootmode="open"><style>${sheet}</style>
${icons()}
<div class="stage"><div class="scroll">
${top()}
<div class="view${look && ` ${look}`}">
${view()}
</div></div>
<output class="sr say-it"></output></div>
</template></div>`
