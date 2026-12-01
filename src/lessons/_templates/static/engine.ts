/** Calculators keep the formula in a pure, tested function; the view only renders it. */
export function compute(a: number, b: number) {
  return { product: a * b };
}
