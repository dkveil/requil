import type { TemplateScope } from '@core/template';
import type { DocPart as DocPartConfig } from '@core/views';
import type { DocRuntime } from '../model/doc-runtime';
import { DocBadge } from './doc-badge';
import { DocLinks } from './doc-links';

type DocPartProps = { part: DocPartConfig; scope: TemplateScope; runtime: DocRuntime };

export const DocPart = ({ part, scope, runtime }: DocPartProps) => {
  if (part.type === 'badge') return <DocBadge badge={part} scope={scope} runtime={runtime} />;
  if (part.type === 'link') return <DocLinks value={runtime.value(scope, part.field)} separator={part.separator} runtime={runtime} />;
  const text = runtime.text(part.text, scope);
  if (part.type === 'text') return text;
  if (part.type === 'small') return part.optional && !text ? null : <small>{text}</small>;
  if (part.optional && !text) return null;
  return (
    <>
      {part.before}
      <code>{part.maxLength ? text.slice(0, part.maxLength) : text}</code>
    </>
  );
};
