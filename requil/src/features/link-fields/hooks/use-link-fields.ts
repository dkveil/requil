import { useState } from 'react';
import { reportSaveError, useBundle, useProjectActions } from '@entities/project';
import { isWebUrl, linkFieldsOf, urlFieldsOfKind } from '@core/data';

const INVALID_URL_MESSAGE = 'Enter an absolute http or https URL.';

export const useLinkFields = (kind: string, id: string) => {
  const bundle = useBundle();
  const { patchEntity } = useProjectActions();
  const [editing, setEditing] = useState('');
  const kindDef = bundle?.kinds[kind] ?? null;
  const entity = (bundle?.entities[kind] ?? []).find((item) => item.id === id) ?? null;
  const isEditable = !!entity && !entity.origin;
  const filled = new Map((entity ? linkFieldsOf(kindDef, entity.data) : []).map((link) => [link.field, link]));
  const fields = urlFieldsOfKind(kindDef);

  const save = async (field: string, value: string) => {
    const url = value.trim();
    if (!isWebUrl(url)) throw new Error(INVALID_URL_MESSAGE);
    await patchEntity(kind, id, { set: { [field]: url } });
  };

  const clear = (field: string) => {
    patchEntity(kind, id, { unset: [field] }).catch(reportSaveError);
  };

  const currentValue = (field: string) => {
    const value = entity?.data[field];
    return typeof value === 'string' ? value : '';
  };

  return { fields, filled, isEditable, editing, setEditing, save, clear, currentValue };
};
