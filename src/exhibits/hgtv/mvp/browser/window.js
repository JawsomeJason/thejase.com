const buttons = (canGoBack, canGoForward) => `
<button type="button" aria-label="Back"${canGoBack ? "" : " disabled"}></button>
<button type="button" aria-label="Forward"${canGoForward ? "" : " disabled"}></button>`

export const browserWindow = ({ address, html }) => `
<nav class="browser" aria-label="Browser">${buttons(false, false)}
<output aria-label="Address">${address}</output>
</nav>
<section class="view" tabindex="0" aria-labelledby="title">${html}</section>
`
