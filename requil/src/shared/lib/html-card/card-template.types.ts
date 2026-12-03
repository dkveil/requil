export type TemplateAttribute = { name: string; value: string };

export type TemplateElement = { type: 'element'; tag: string; attributes: TemplateAttribute[]; children: TemplateNode[] };

export type TemplateText = { type: 'text'; text: string };

export type TemplateNode = TemplateElement | TemplateText;

export type CardTemplate = { nodes: TemplateNode[]; css: string };

export type CardItem<S> = { scope: S; className?: string; feature?: string };

export type CardTemplateScope<S> = {
  fill: (scope: S, text: string) => string;
  items: (scope: S, path: string) => CardItem<S>[];
  isPresent: (scope: S, path: string) => boolean;
};
