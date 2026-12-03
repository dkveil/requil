export const editDistance = (left: string, right: string) => {
  const previous = Array.from({ length: right.length + 1 }, (_value, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    let diagonal = previous[0] ?? 0;
    previous[0] = row;
    for (let column = 1; column <= right.length; column += 1) {
      const above = previous[column] ?? 0;
      const cost = left[row - 1] === right[column - 1] ? 0 : 1;
      previous[column] = Math.min(above + 1, (previous[column - 1] ?? 0) + 1, diagonal + cost);
      diagonal = above;
    }
  }
  return previous[right.length] ?? 0;
};

export const closestNames = (candidates: string[], wanted: string, limit: number): string[] =>
  candidates
    .map((candidate) => ({ candidate, score: candidate.includes(wanted) || wanted.includes(candidate) ? 0 : editDistance(wanted, candidate) }))
    .sort((left, right) => left.score - right.score)
    .slice(0, limit)
    .map((item) => item.candidate);
