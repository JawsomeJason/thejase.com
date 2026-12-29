export function mortgage({ loan, rate, months }) {
  const monthly = rate / 1200
  const payment = monthly ? (loan * monthly) / (1 - (1 + monthly) ** -months) : loan / months
  const rows = []
  let balance = loan
  for (let month = 1; month <= months; month++) {
    const interest = balance * monthly
    const principal = Math.min(payment - interest, balance)
    balance = month === months ? 0 : balance - principal
    rows.push({ month, interest, principal, balance })
  }
  return { payment, interest: rows.reduce((sum, row) => sum + row.interest, 0), rows }
}

export const byYear = (rows) => Array.from({ length: Math.ceil(rows.length / 12) }, (_, i) => {
  const year = rows.slice(i * 12, i * 12 + 12)
  const sum = (key) => year.reduce((all, row) => all + row[key], 0)
  return { year: i + 1, interest: sum("interest"), principal: sum("principal"), balance: year.at(-1).balance }
})
