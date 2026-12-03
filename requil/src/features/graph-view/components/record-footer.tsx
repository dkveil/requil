import { kindObjectDef } from '@core/data';
import type { FooterConfig } from '@core/views';
import { useOpenBackref } from '../hooks/use-open-backref';
import { nodeItems } from '../model/build-graph-nodes';
import { FEATURE_CLASS, originProps, prefixClasses } from '../model/graph-classes';
import type { GraphEnv, GraphNode } from '../model/graph-model.types';
import { backrefEntities } from '../model/node-relations';
import { itemLabel, itemScope, renderText } from '../model/node-text';

type RecordFooterProps = { env: GraphEnv; node: GraphNode; footer: FooterConfig };

export const RecordFooter = ({ env, node, footer }: RecordFooterProps) => {
  const openBackref = useOpenBackref();
  const { bundle, engine, switchState } = env;
  const lines = footer.lines ? nodeItems(engine, switchState, node, footer.lines) : [];
  const notes = footer.notes ? nodeItems(engine, switchState, node, footer.notes) : [];
  const backrefs = footer.backrefs;
  const referencing = backrefs ? backrefEntities(env, backrefs.kind, backrefs.field, node.id) : [];
  if (!lines.length && !notes.length && !referencing.length) return null;
  return (
    <footer>
      {lines.map((item, index) => (
        <div key={`line-${index}`} className={item.by ? FEATURE_CLASS : undefined}>
          {itemLabel(bundle, itemScope(bundle, node, footer.lines ?? '', item.value))}
        </div>
      ))}
      {backrefs
        ? referencing.map((entity) => (
            <button
              key={`ref-${entity.id}`}
              className={prefixClasses(backrefs.className) || undefined}
              {...{ [`data-${backrefs.attribute}`]: entity.id }}
              onPointerDown={(event) => openBackref(backrefs.kind, entity.id, event)}
            >
              {renderText(bundle, { value: entity.data, def: kindObjectDef(bundle, backrefs.kind), entity: entity.entity }, backrefs.text)}
            </button>
          ))
        : null}
      {notes.map((item, index) => (
        <p key={`note-${index}`} {...originProps(item, env.litSwitch)}>
          {itemLabel(bundle, itemScope(bundle, node, footer.notes ?? '', item.value))}
        </p>
      ))}
    </footer>
  );
};
