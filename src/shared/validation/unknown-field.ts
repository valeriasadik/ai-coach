/**
 * Message for a strict zod object in a file someone may have edited by hand:
 * names the field, so a typing mistake can be found.
 */
export function unknownField(issue: { code?: string; keys?: string[] }): string | undefined {
  if (issue.code !== 'unrecognized_keys') return undefined
  return `has an unknown field "${(issue.keys ?? []).join('", "')}"`
}
