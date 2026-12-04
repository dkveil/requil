import { RelationsBlock, useRelationsBlock } from '@features/details';
import { EntityEditor } from '@features/entity-editor';
import { LinkFieldsEditor } from '@features/link-fields';
import { LocalGraph } from '@features/links-view';
import { requestEntityCreate, requestEntityDelete } from '@features/entity-lifecycle';
import type { PageTarget } from '@entities/project';
import { useModalFocus } from '@shared/lib/overlay';

import { useEntityPage } from '../hooks/use-entity-page';
import { PageHeader } from './page-header';
import { PageProperties } from './page-properties';
import { PageTexts } from './page-texts';

type EntityPageProps = { page: PageTarget };

const STATE_KEY = 'state';
const MISSING_TEXT = 'This entity does not exist in the project.';

export const EntityPage = ({ page }: EntityPageProps) => {
  const { bundle, model, projectName, viewName, canShowInView, isEditable, isEditing, setIsEditing, close, openTarget, showInView, actions, optionLabel } = useEntityPage(page);
  const { relations, brokenLinkTitle } = useRelationsBlock(page.kind, page.id);
  const containerRef = useModalFocus<HTMLDivElement>(isEditing ? () => setIsEditing(false) : close);
  const relationActions = { ...actions, brokenLinkTitle };
  return (
    <div ref={containerRef} className="bp-page-layer" role="region" aria-label={model ? `${model.kindName}: ${model.title}` : 'Page'} tabIndex={-1} data-page={`${page.kind}/${page.id}`}>
      <PageHeader
        projectName={projectName}
        kindPlural={model?.kindPlural ?? page.kind}
        title={model?.title ?? page.id}
        viewName={viewName}
        canShowInView={canShowInView && !!model}
        isEditable={isEditable}
        isEditing={isEditing}
        onShowInView={showInView}
        onEdit={() => setIsEditing(true)}
        onDelete={() => requestEntityDelete({ kind: page.kind, id: page.id })}
        createLabel={model?.kindDef ? `New ${model.kindDef.name}` : null}
        onCreate={() => requestEntityCreate({ kind: page.kind, preset: {}, viewId: null, openAs: 'page' })}
        onClose={close}
      />
      <article className="bp-page">
        {!model ? (
          <p className="bp-page-missing">{MISSING_TEXT}</p>
        ) : (
          <>
            <p className="bp-page-kind">{model.kindName}</p>
            <h1 className="bp-page-title">{model.title}</h1>
            {isEditing && bundle && model.kindDef && model.entity ? (
              <EntityEditor bundle={bundle} kind={model.kindDef} entity={model.entity} stateKey={STATE_KEY} optionLabel={optionLabel} onClose={() => setIsEditing(false)} />
            ) : (
              <>
                <LinkFieldsEditor kind={page.kind} id={page.id} />
                <PageProperties properties={model.properties} onOpen={openTarget} />
                <PageTexts texts={model.texts} brokenTitle={brokenLinkTitle} onOpen={openTarget} />
              </>
            )}
            <LocalGraph kind={page.kind} id={page.id} onOpen={openTarget} />
            {relations && (
              <footer className="bp-page-relations">
                <RelationsBlock title={relations.title} sections={relations.sections} actions={relationActions} />
              </footer>
            )}
          </>
        )}
      </article>
    </div>
  );
};
