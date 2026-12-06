/**
 * Marks a list item as hidden on phones until its PhoneFirstSet is opened (NP-13).
 * Kept outside the client component so server components can call it too.
 * Spread on each child: `{...phoneExtra(index, firstSet)}`.
 */
export function phoneExtra(index: number, firstSet: number): { "data-phone-extra"?: "" } {
  return index >= firstSet ? { "data-phone-extra": "" } : {};
}
