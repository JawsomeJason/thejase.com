import { money } from '../base/text.js'

export const BACK = 'Back this project'
export const number = (value, name) => `<div><dt>${value}</dt><dd>${name}</dd></div>`
export const pledged = (got, goal) => number(got, `pledged of ${money(goal)} goal`)
