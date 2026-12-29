import { COMPANIES, type Company } from "./words.ts";

export const HOME = "/";
export const CONTACT = "/contact/";
export const RESUME = "/resume/";
export const addressOf = (company: Company) => `/${company}/`;
/** Every page the arrows pass, from the wall to the form. */
export const ORDER = [HOME, ...COMPANIES.map(addressOf), CONTACT];
