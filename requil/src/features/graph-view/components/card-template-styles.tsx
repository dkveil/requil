import type { GraphViewConfig } from '@core/views';
import { scopeCss } from '@shared/lib/html-card';
import { cardTemplateKey, cardTemplateOf, htmlCardOf } from '../model/card-templates';

type CardTemplateStylesProps = { config: GraphViewConfig };

const scopedStyles = (config: GraphViewConfig): [string, string][] => {
  const styles = new Map<string, string>();
  for (const nodeConfig of config.nodes) {
    const card = htmlCardOf(nodeConfig);
    if (!card?.html) continue;
    const key = cardTemplateKey(card.template);
    const css = scopeCss(cardTemplateOf(card.html).css, key);
    if (css && !styles.has(key)) styles.set(key, css);
  }
  return [...styles];
};

export const CardTemplateStyles = ({ config }: CardTemplateStylesProps) => (
  <>
    {scopedStyles(config).map(([key, css]) => (
      <style key={key} data-bp-card-style={key}>
        {css}
      </style>
    ))}
  </>
);
