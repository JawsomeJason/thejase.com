import assert from "node:assert/strict"
import test from "node:test"
import { byYear, mortgage } from "./mortgage.js"

test("the payment, the interest and the last balance of a loan", () => {
  const { payment, interest, rows } = mortgage({ loan: 200000, rate: 6, months: 360 })
  assert.equal(payment.toFixed(2), "1199.10")
  assert.equal(Math.round(interest), 231676)
  assert.equal(rows.at(-1).balance, 0)
  assert.equal(Math.round(rows.reduce((sum, { principal }) => sum + principal, 0)), 200000)
  assert.equal(byYear(rows).length, 30)
})

test("a loan without interest, and a term that ends within a year", () => {
  const { payment, interest, rows } = mortgage({ loan: 1800, rate: 0, months: 18 })
  assert.deepEqual([payment, interest, byYear(rows).length], [100, 0, 2])
})
