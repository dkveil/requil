import { ALIAS_SEPARATOR, isAllowedRefValue, resolveRefTarget, VIRTUAL_KIND_LABELS } from '@core/data';
import type { FieldDef } from '@core/model';
import { titleOf, type DisplayContext } from '../model/display-value';

type RefLinkProps = {
  context: DisplayContext;
  def: Extract<FieldDef, { type: 'ref' }>;
  value: string;
  readOnlyLabel: string;
  onNavigate: (kind: string, id: string) => void;
};

export const RefLink = ({ context, def, value, readOnlyLabel, onNavigate }: RefLinkProps) => {
  const resolved = resolveRefTarget(context.bundle, def, value);
  const target = resolved?.entity;
  if (!target) return <span className={def.loose || isAllowedRefValue(def, value) ? 'bp-list-ref' : 'bp-list-ref bp-list-missing'}>{value}</span>;
  const title = titleOf(context, target.kind, target.id, target.data);
  const separator = value.indexOf(ALIAS_SEPARATOR);
  if (separator > 0) {
    return (
      <span className="bp-list-ref bp-list-foreign" title={readOnlyLabel}>
        <i>{value.slice(0, separator)}</i>
        {title}
      </span>
    );
  }
  const kindName = context.bundle.kinds[target.kind]?.name ?? VIRTUAL_KIND_LABELS[target.kind]?.name ?? target.kind;
  return (
    <button type="button" className="bp-list-go" onClick={() => onNavigate(target.kind, target.id)}>
      <span>{resolved.element ? `${title} #${resolved.element}` : title}</span>
      <i>{kindName}</i>
    </button>
  );
};
