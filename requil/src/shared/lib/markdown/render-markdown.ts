import { Marked } from 'marked';

import { parseCardTemplate, type TemplateNode } from '../html-card';

const TASK_DONE = 'done';
const TASK_OPEN = 'open';

const markdown = new Marked({
  gfm: true,
  breaks: false,
  async: false,
  renderer: {
    checkbox: ({ checked }) => `<span class="bp-md-task" data-task="${checked ? TASK_DONE : TASK_OPEN}"></span>`,
  },
});

export const markdownNodes = (source: string, inline: boolean): TemplateNode[] => {
  const html = inline ? markdown.parseInline(source, { async: false }) : markdown.parse(source, { async: false });
  return parseCardTemplate(html).nodes;
};
