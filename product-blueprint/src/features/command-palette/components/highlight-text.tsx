import { matchRange } from '../model/matches-query';

type HighlightTextProps = { text: string; query: string };

export const HighlightText = ({ text, query }: HighlightTextProps) => {
  const range = matchRange(text, query);
  if (!range) return <>{text}</>;
  const [start, end] = range;
  return (
    <>
      {text.slice(0, start)}
      <mark>{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
};
