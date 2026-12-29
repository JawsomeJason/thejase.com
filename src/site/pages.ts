import { COMPANIES, type Company } from "./words.ts";

export const HOME = "/";
export const CONTACT = "/contact/";
export const addressOf = (company: Company) => `/${company}/`;
