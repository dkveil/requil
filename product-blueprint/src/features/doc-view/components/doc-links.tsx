import { Fragment } from 'react';
import type { DocRuntime } from '../model/doc-runtime';
import { toDataAttribute, toDomClass } from '../model/dom-names';
import { toText } from '../model/field-labels';

type DocLinkProps = { target: string; runtime: DocRuntime };

const DocLink = ({ target, runtime }: DocLinkProps) => {
  const { link } = runtime;
  if (!link) return target;
  const id = target.split(link.separator)[0] ?? '';
  if (!runtime.isLinkTarget(id)) return target || link.empty;
  const attributes = { [toDataAttribute(link.attribute)]: id };
  return (
    <button className={toDomClass(link.className)} {...attributes} onClick={() => runtime.onLink(id)}>
      {target}
    </button>
  );
};

type DocLinksProps = { value: unknown; separator: string; runtime: DocRuntime };

export const DocLinks = ({ value, separator, runtime }: DocLinksProps) => {
  if (!Array.isArray(value)) return <DocLink target={toText(value)} runtime={runtime} />;
  return value.map((item, index) => (
    <Fragment key={index}>
      {index > 0 && separator}
      <DocLink target={toText(item)} runtime={runtime} />
    </Fragment>
  ));
};
