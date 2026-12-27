/** "978-2-7234-8852-5": the digits of a barcode (EAN-8, UPC, EAN-13) or of an old ISBN, spaces and dashes aside. */
export function readBarcode(text: string): string | null {
  const code = text.replace(/[\s-]/g, '').toUpperCase()
  return /^(\d{8}|\d{9}[\dX]|\d{12,13})$/.test(code) ? code : null
}
