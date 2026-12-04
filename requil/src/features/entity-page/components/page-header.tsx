type PageHeaderProps = {
  projectName: string;
  kindPlural: string;
  title: string;
  viewName: string;
  canShowInView: boolean;
  isEditable: boolean;
  isEditing: boolean;
  onShowInView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  createLabel: string | null;
  onCreate: () => void;
  onClose: () => void;
};

const CLOSE_LABEL = 'Close page (Esc)';

export const PageHeader = ({ projectName, kindPlural, title, viewName, canShowInView, isEditable, isEditing, onShowInView, onEdit, onDelete, createLabel, onCreate, onClose }: PageHeaderProps) => (
  <header className="bp-page-bar">
    <nav className="bp-page-crumbs" aria-label="Breadcrumb">
      <span>{projectName}</span>
      <span aria-hidden="true">/</span>
      <span>{kindPlural}</span>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{title}</span>
    </nav>
    <div className="bp-page-actions">
      {canShowInView && (
        <button type="button" className="bp-page-action" title={viewName ? `Show in ${viewName}` : undefined} onClick={onShowInView}>
          Show in view
        </button>
      )}
      {!!createLabel && !isEditing && (
        <button type="button" className="bp-page-action bp-page-new" title={createLabel} onClick={onCreate}>
          New
        </button>
      )}
      {isEditable && !isEditing && (
        <>
          <button type="button" className="bp-page-action" onClick={onEdit}>
            Edit
          </button>
          <button type="button" className="bp-page-action bp-page-delete" onClick={onDelete}>
            Delete
          </button>
        </>
      )}
      <button type="button" className="bp-page-close" title={CLOSE_LABEL} aria-label={CLOSE_LABEL} onClick={onClose}>
        ×
      </button>
    </div>
  </header>
);
