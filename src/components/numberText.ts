/**
 * Normalize typed number text before `Number()`: CJK keyboards produce full-width digits,
 * decimal points and minus signs (`５．２５`, `－３`), and lesson text uses the typographic
 * minus (U+2212). NFKC maps the full-width forms to ASCII; the minus signs are mapped by hand.
 */
export function normalizeNumberText(text: string): string {
  return text.normalize('NFKC').replace(/[−﹣]/g, '-').trim();
}
