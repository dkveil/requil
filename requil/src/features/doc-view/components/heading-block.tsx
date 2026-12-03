const HEADING_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;

type HeadingBlockProps = { level: number; text: string };

export const HeadingBlock = ({ level, text }: HeadingBlockProps) => {
  const Tag = HEADING_TAGS[level - 1] ?? HEADING_TAGS[0];
  return <Tag>{text}</Tag>;
};
