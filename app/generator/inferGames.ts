// allGames must be sorted longest first, so a name that contains a shorter one
// (e.g. "campanella2" contains "campanella") is matched before the shorter one
export function inferGames(resolvedGoal: string, allGames: ReadonlyArray<string>): ReadonlyArray<string> {
  const matches: Array<string> = [];
  let remaining = resolvedGoal;

  // special cases
  if (
    allGames.includes("campanella") &&
    (remaining.includes("Campanella 1/2/3") ||
      remaining.includes("Campanella 1, 2, and 3") ||
      remaining.includes("Campanella Trilogy") ||
      remaining.includes("CAMPANELLA TRILOGY"))
  ) {
    matches.push("campanella");
    matches.push("campanella2");
    matches.push("campanella3");
    remaining = remaining.replaceAll("Campanella 1/2/3", " ");
    remaining = remaining.replaceAll("Campanella 1, 2, and 3", " ");
    remaining = remaining.replaceAll("Campanella Trilogy", " ");
    remaining = remaining.replaceAll("CAMPANELLA TRILOGY", " ");
  }
  if (allGames.includes("miniandmax") && /mini & max/i.test(remaining)) {
    matches.push("miniandmax");
    remaining = remaining.replaceAll(/mini & max/gi, " ");
  }
  remaining = stripText(remaining);

  for (const candidate of allGames) {
    const stripped = stripText(candidate);
    const regex = new RegExp(stripped, "g");
    if (regex.test(remaining)) {
      matches.push(candidate);
      remaining = remaining.replace(regex, " ");
    }
  }

  matches.sort((a, b) => a.localeCompare(b));
  return matches;
}

function stripText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}