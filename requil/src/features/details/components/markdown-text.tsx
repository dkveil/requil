import { useMemo } from 'react';

import { useProjectIndex } from '@entities/project';
import { cn } from '@shared/lib/cn';

import { buildMarkdownModel } from '../model/markdown-model';
import { renderMarkdownNodes } from './markdown-nodes';
import { DEFAULT_BROKEN_TITLE, WikiText } from './wiki-text';
import '../markdown.css';

type MarkdownTextProps = { text: string; brokenTitle?: string; className?: string; onOpen: (kind: string, id: string) => void };

export const MarkdownText = ({ text, brokenTitle = DEFAULT_BROKEN_TITLE, className, onOpen }: MarkdownTextProps) => {
  const index = useProjectIndex();
  const model = useMemo(() => buildMarkdownModel(index, text), [index, text]);
  if (model.isPlain) return <WikiText text={text} brokenTitle={brokenTitle} onOpen={onOpen} />;
  const children = renderMarkdownNodes(model.nodes, { links: model.links, brokenTitle, onOpen });
  return model.isBlock ? <div className={cn('bp-md', className ?? null)}>{children}</div> : <>{children}</>;
};
