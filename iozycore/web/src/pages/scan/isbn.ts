/**
 * An old ISBN ("2723488527", dashes and spaces aside) as the EAN-13 printed on
 * the book: the sources know both, a learned code is kept under the EAN-13
 * only. Any other code comes back as it is.
 */
export function toEan13(code: string): string {
  const isbn = code.replace(/[\s-]/g, '')
  if (!/^\d{9}[\dXx]$/.test(isbn)) return code
  // A wrong check digit is a typing mistake: it must not become the number of another book.
  const check = [...isbn].reduce((total, digit, i) => total + (/x/i.test(digit) ? 10 : Number(digit)) * (10 - i), 0)
  if (check % 11 !== 0) return code
  const start = `978${isbn.slice(0, 9)}`
  const sum = [...start].reduce((total, digit, i) => total + Number(digit) * (i % 2 === 0 ? 1 : 3), 0)
  return `${start}${(10 - (sum % 10)) % 10}`
}
