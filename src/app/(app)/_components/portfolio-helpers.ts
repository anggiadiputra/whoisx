// Renewal price as whole rupiah, e.g. "Rp 150.000"
export function formatRenewalPrice(price: number) {
  return `Rp ${parseInt(price.toString()).toLocaleString('id-ID')}`
}
