import { CurrencySpec } from '../types';

export function formatCurrencyAmount(amount: number, spec?: CurrencySpec): string {
  if (!spec) {
    return `$${amount.toFixed(2)}`;
  }

  const fixed = amount.toFixed(spec.exp);
  const [intPart, decPart] = fixed.split('.');
  const withThousands = spec.thousands_sep
    ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, spec.thousands_sep)
    : intPart;

  const numStr =
    spec.exp > 0 && decPart !== undefined
      ? `${withThousands}${spec.decimal_sep}${decPart}`
      : withThousands;

  const space = spec.space_between ? ' ' : '';
  return spec.symbol_left ? `${spec.symbol}${space}${numStr}` : `${numStr}${space}${spec.symbol}`;
}
