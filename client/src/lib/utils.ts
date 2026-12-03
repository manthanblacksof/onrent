export { cn } from "cn"

// ₹1.2 Cr / ₹85 L / ₹25,000
export function formatPrice(n: number) {
  if (n >= 1e7) return `₹${+(n / 1e7).toFixed(2)} Cr`
  if (n >= 1e5) return `₹${+(n / 1e5).toFixed(2)} L`
  return `₹${n.toLocaleString("en-IN")}`
}
