export const SHEET = [
  ['Claim', 'Office', 'Visit', 'Code', 'Paid'],
  ['TEST-0001', 'Sample A', '6/4/2018', 'DEMO-1', '80.00'],
  ['TEST-0002', 'Sample A', '6/4/2018', 'DEMO-7', '1,204.50'],
  ['TEST-0003', 'Sample B', '6/5/2018', 'DEMO-1', '80.00'],
  ['TEST-0004', 'Sample C', '6/5/2018', 'DEMO-7', '1,204.50'],
  ['TEST-0005', 'Sample C', '6/5/2018', 'DEMO-7', '1,204.50'],
  ['TEST-0006', 'Sample B', '6/6/2018', 'DEMO-2', '145.25'],
  ['TEST-0007', 'Sample D', '6/6/2018', 'DEMO-7', '960.00'],
  ['TEST-0008', 'Sample B', '6/7/2018', 'DEMO-1', '80.00'],
  ['TEST-0009', 'Sample A', '6/7/2018', 'DEMO-2', '145.25'],
]

const csv = rows => rows.map(row => row.map(cell => cell.includes(',') ? `"${cell}"` : cell).join(',')).join('\n')
const older = (name, date, claims) => ({ name, date, text: csv(SHEET.slice(0, claims + 1)) })
export const saved = name => ({ name, date: 'Today', text: csv(SHEET) })

/** What lies on the computer before anybody saves. */
export const folders = () => ({
  Desktop: [older('claims.csv', '6/1/2018', 4), older('claims-old.csv', '5/4/2018', 2)],
  Documents: [older('claims (1).csv', '5/31/2018', 3), older('claims-may.csv', '5/31/2018', 8)],
  Downloads: [older('claims (1).csv', '6/4/2018', 5), older('claims (2).csv', '6/6/2018', 6), older('claims-june.csv', '6/6/2018', 7)],
})
