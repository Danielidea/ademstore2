/**
 * Utility functions for formatting data.
 */

/**
 * Format a number as FCFA currency.
 * @param amount - The amount to format (can be string or number)
 * @returns Formatted currency string (e.g., "500 F CFA", "10 000 F CFA")
 */
export function formatCurrency(amount: string | number): string {
  const numAmount = typeof amount === "string" ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) {
    return "0 F CFA";
  }

  // Format with space as thousands separator
  const formatted = numAmount
    .toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");

  return `${formatted} F CFA`;
}
