/** What the form and its handler agree on. */
export const HONEYPOT_FIELD = "fax";
export const MAIL = { label: "Write to me", href: "mailto:thejase@gmail.com" };

// https://html.spec.whatwg.org/multipage/input.html#valid-e-mail-address
const EMAIL = /^[a-z\d.!#$%&'*+/=?^_`{|}~-]+@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)*$/i;
export const LONGEST = { email: 254, message: 5000, name: 120 };

export const isEmail = (value: string) => value.length <= LONGEST.email && EMAIL.test(value);
export const isMessage = (value: string) => value.length > 0 && value.length <= LONGEST.message;
/** One line, because it stands beside the address in the mail. An empty name is fine. */
export const isName = (value: string) => value.length <= LONGEST.name && !/[\r\n]/.test(value);
