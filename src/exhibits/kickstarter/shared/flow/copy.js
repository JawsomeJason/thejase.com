export function addCopy(flow) {
  const { takeFocus } = flow.stage

  async function copy(text, button) {
    if (navigator.clipboard)
      return navigator.clipboard.writeText(text).then(
        () => true,
        () => false,
      )
    const field = Object.assign(document.createElement('textarea'), { value: text, className: 'sr' })
    button.after(field)
    field.select()
    const done = document.execCommand('copy')
    field.remove()
    takeFocus(button)
    return done
  }

  Object.assign(flow, { copy })
}
