// Resolve all probes before effects, using only the selected adapter facts.
export function versionClis(selected: readonly string[], facts: ReadonlyMap<string, { cli: string }>): string[] {
  const clis = new Set(["herdr"]);
  for (const harness of selected) {
    const cli = facts.get(harness)?.cli;
    if (!cli) throw new Error(`No cli fact for smoke harness ${harness}`);
    clis.add(cli);
  }
  return [...clis];
}
