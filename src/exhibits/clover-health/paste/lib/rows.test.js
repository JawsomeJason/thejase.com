import assert from 'node:assert/strict'
import { test } from 'node:test'
import { read, readClipboard, readFile } from './rows.js'

const HEAD = 'Claim\tOffice\tVisit\tCode\tPaid'
const row = (claim, paid = '80.00') => `${claim}\tSample A\t6/4/2018\tDEMO-1\t${paid}`

test('a header row is no claim', () => assert.deepEqual(read(`${HEAD}\r\n${row('TEST-1')}\r\n`), { claims: 1, without: 0 }))
test('rows without a header are claims from the first one on', () => assert.equal(read(`${row('TEST-1')}\n${row('TEST-2')}`).claims, 2))
test('the claim may stand in another column', () => assert.equal(read('Paid\tNotes\tClaim number\n12\tcall back\tTEST-1\n').claims, 1))
test('an empty line is no claim and nothing is said of it', () => assert.deepEqual(read(`${HEAD}\n${row('TEST-1')}\n\t\t\t\t\n${row('TEST-2')}\n`), { claims: 2, without: 0 }))
test('under a merged claim the cell is empty, so that row is no second claim, and it is counted', () => assert.deepEqual(read(`${row('TEST-1')}\n${row('')}\n`), { claims: 1, without: 1 }))
test('under any other merged cell the claim stays a claim', () => assert.equal(read(`${row('TEST-1')}\nTEST-2\t\t6/4/2018\tDEMO-1\t80.00\n`).claims, 2))
test('commas in numbers make no new cells', () => assert.equal(read(`${row('TEST-1', '1,204.50')}\n${row('TEST-2', '1,204.50')}`).claims, 2))
test('500 rows are 500 claims', () => assert.equal(read([HEAD, ...Array.from({ length: 500 }, (_, at) => row(`TEST-${at}`))].join('\r\n')).claims, 500))
test('only one cell is no claim, also when it is a number with a comma', () => {
  assert.equal(read('TEST-1\r\n').refused, 'one cell')
  assert.equal(read('1,204.50').refused, 'one cell')
})
test('a picture is refused, but not the picture that Excel puts beside the text', () => {
  const picture = new File(['x'], 'image.png', { type: 'image/png' })
  assert.equal(readClipboard({ getData: () => '', files: [picture] }).refused, 'picture')
  assert.equal(readClipboard({ getData: () => row('TEST-1'), files: [picture] }).claims, 1)
  assert.equal(readClipboard({ getData: () => '', files: [] }).refused, 'nothing')
})
test('a break, a tab and a quote inside a cell do not break the row', () => {
  assert.deepEqual(read('TEST-1\t"Sample ""A""\nsecond\tfloor"\t80\nTEST-2\tOffice 5" A\t80\n'), { claims: 2, without: 0 })
})
test('a header alone, a column alone and a pasted sentence hold no claims', () => {
  assert.equal(read(HEAD).refused, 'no claims')
  assert.equal(read('TEST-1\nTEST-2').refused, 'no claims')
  assert.equal(read('Hello,\nplease call me at 5.').refused, 'no claims')
})
test('a date or an amount in the first column is no claim number', () => {
  for (const cell of ['6/4/2018', '2018-06-04', '80.00', '1,204.50', '$80', '(80.00)']) assert.equal(read(`${cell}\tDEMO-1`).refused, 'no claims', cell)
  for (const cell of ['TEST-0001', '20180604', '18-1234567', 'C1.2']) assert.equal(read(`${cell}\tDEMO-1`).claims, 1, cell)
})
test('a file with commas and a file with semicolons, and a workbook that is no text', async () => {
  const file = (text, name) => new File([text], name)
  assert.equal((await readFile(file('\ufeffClaim,Office,Paid\nTEST-1,"Sample, A","1,204.50"\n', 'a.csv'))).claims, 1)
  assert.equal((await readFile(file('TEST-1;A;80\n', 'a.csv'))).claims, 1)
  assert.equal((await readFile(file('Claim,Paid\nTEST-1,80\n', 'a.csv'))).claims, 1)
  assert.equal((await readFile(file('PK\u0003\u0004', 'a.xlsx'))).refused, 'workbook')
})
