import type { HtmlCardConfig } from '@core/views';
import { expandCardTemplate } from '@shared/lib/html-card';
import { cardTemplateOf } from '../model/card-templates';
import type { GraphEnv, GraphNode } from '../model/graph-model.types';
import { htmlCardScope } from '../model/html-card-scope';
import '../html-card.css';

type HtmlCardBodyProps = { env: GraphEnv; node: GraphNode; card: HtmlCardConfig };

const HTML_CARD_CLASS = 'bp-html-card';

export const HtmlCardBody = ({ env, node, card }: HtmlCardBodyProps) => {
  if (card.html == null) {
    return (
      <header>
        <h2>{node.id}</h2>
        <p>Card template “{card.template}” is missing.</p>
      </header>
    );
  }
  const { root, adapter } = htmlCardScope(env, node);
  const html = expandCardTemplate(cardTemplateOf(card.html).nodes, root, adapter);
  return <div className={HTML_CARD_CLASS} dangerouslySetInnerHTML={{ __html: html }} />;
};
