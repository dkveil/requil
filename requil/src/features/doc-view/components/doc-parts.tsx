import type { TemplateScope } from '@core/template';
import type { DocPart as DocPartConfig } from '@core/views';
import type { DocRuntime } from '../model/doc-runtime';
import { DocPart } from './doc-part';

type DocPartsProps = { parts: DocPartConfig[]; scope: TemplateScope; runtime: DocRuntime };

export const DocParts = ({ parts, scope, runtime }: DocPartsProps) =>
  parts.map((part, index) => <DocPart key={index} part={part} scope={scope} runtime={runtime} />);
