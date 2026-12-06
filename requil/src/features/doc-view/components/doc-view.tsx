import type { ViewProps } from '@core/model';
import { useDocView } from '../hooks/use-doc-view';
import { toDomClass, toDomId } from '../model/dom-names';
import { DocBlockView } from './doc-block';
import '../doc-view.css';

const HIDDEN_BAR_ID = 'bar';

export const DocView = ({ view }: ViewProps) => {
  const doc = useDocView(view);
  if (doc.status === 'loading') return null;
  if (doc.status === 'invalid') {
    return (
      <section className="bp-shell-message">
        <h2>{view.name}</h2>
        <p>Invalid view configuration: {doc.error}</p>
      </section>
    );
  }
  return (
    <>
      <section id={toDomId(doc.config.layer)} data-bp-doc="">
        <div className={toDomClass(doc.config.page)}>
          {doc.blocks.map((block, index) => (
            <DocBlockView key={index} block={block} scope={doc.root} runtime={doc.runtime} />
          ))}
        </div>
      </section>
      <div id={toDomId(HIDDEN_BAR_ID)} hidden />
    </>
  );
};
