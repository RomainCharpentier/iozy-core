/** "978-2-7234-8852-5": the digits of a barcode (EAN-8, UPC, EAN-13) or of an old ISBN, spaces and dashes aside. */
export function readBarcode(text: string): string | null {
  const code = text.replace(/[\s-]/g, '').toUpperCase()
  // Eight digits can also be two years ("1914-1918"): the check digit tells them apart.
  if (/^\d{8}$/.test(code)) return [...code].reduce((sum, d, i) => sum + Number(d) * (i % 2 === 0 ? 3 : 1), 0) % 10 === 0 ? code : null
  return /^(\d{9}[\dX]|\d{12,13})$/.test(code) ? code : null
}
