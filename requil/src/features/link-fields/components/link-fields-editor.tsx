import { LinkIcons, NameDialog } from '@shared/components';
import { useLinkFields } from '../hooks/use-link-fields';
import '../link-fields.css';

type LinkFieldsEditorProps = { kind: string; id: string };

const ADD_LABEL = 'Add link';
const CHANGE_LABEL = 'Change';
const CLEAR_LABEL = 'Clear';
const SAVE_LABEL = 'Save';
const SAVING_LABEL = 'Saving…';
const DIALOG_TITLE = 'Link:';
const DIALOG_TITLE_ID = 'bp-link-dialog-title';
const URL_LABEL = 'URL';
const URL_PLACEHOLDER = 'https://';
const LEAD = 'Paste a link, for example to a design frame.';

export const LinkFieldsEditor = ({ kind, id }: LinkFieldsEditorProps) => {
  const links = useLinkFields(kind, id);
  if (!links.fields.length) return null;
  return (
    <div className="bp-link-fields">
      {links.fields.map((field) => {
        const link = links.filled.get(field);
        return (
          <div key={field} className="bp-link-field" data-link-field={field}>
            <span className="bp-link-field-name">{field}</span>
            {link ? (
              <>
                <LinkIcons links={[link]} />
                <a className="bp-link-field-host" href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.host}
                </a>
                {links.isEditable && (
                  <>
                    <button type="button" className="bp-link-field-action" data-action="change" onClick={() => links.setEditing(field)}>
                      {CHANGE_LABEL}
                    </button>
                    <button type="button" className="bp-link-field-action" data-action="clear" onClick={() => links.clear(field)}>
                      {CLEAR_LABEL}
                    </button>
                  </>
                )}
              </>
            ) : (
              links.isEditable && (
                <button type="button" className="bp-link-field-action bp-add-link" data-action="add" onClick={() => links.setEditing(field)}>
                  {ADD_LABEL}
                </button>
              )
            )}
          </div>
        );
      })}
      {!!links.editing && (
        <NameDialog
          title={`${DIALOG_TITLE} ${links.editing}`}
          titleId={DIALOG_TITLE_ID}
          lead={LEAD}
          fieldLabel={URL_LABEL}
          inputType="url"
          placeholder={URL_PLACEHOLDER}
          initialName={links.currentValue(links.editing)}
          submitLabel={SAVE_LABEL}
          pendingLabel={SAVING_LABEL}
          onSubmit={(value) => links.save(links.editing, value)}
          onClose={() => links.setEditing('')}
        />
      )}
    </div>
  );
};
