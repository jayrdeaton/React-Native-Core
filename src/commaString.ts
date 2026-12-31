/** A number with a comma at each thousand (`1,234,567.891`). Decimals are left as they are. The same in every locale. */
export function commaString(value: number): string {
  const [whole, decimals] = String(value).split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return decimals === undefined ? grouped : `${grouped}.${decimals}`
}
