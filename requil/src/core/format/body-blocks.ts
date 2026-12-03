const HEADING_PATTERN = /^## +(.*\S)\s*$/;

export type BodyBlock = { heading: string | null; lines: string[] };

export const splitBody = (body: string): BodyBlock[] => {
  const blocks: BodyBlock[] = [{ heading: null, lines: [] }];
  for (const line of body.split('\n')) {
    const match = HEADING_PATTERN.exec(line);
    if (match?.[1]) {
      blocks.push({ heading: match[1], lines: [] });
      continue;
    }
    blocks[blocks.length - 1]?.lines.push(line);
  }
  return blocks;
};

export const blockContent = (block: BodyBlock) => block.lines.map((line) => line.trimEnd()).filter((line) => line.trim() !== '');

export const blockText = (block: BodyBlock) => {
  const inner = block.lines.join('\n').trim();
  if (block.heading == null) return inner;
  return inner ? `## ${block.heading}\n\n${inner}` : `## ${block.heading}`;
};
