import { DETAILS_FILE } from '@core/bundle';
import { mergeDetails } from './merge-details';
import { packLayoutOf, type PackFiles } from './pack-layout';

export type PackFileSource = { files: PackFiles; viewOrder?: string[] };

const withoutDetails = (files: PackFiles): PackFiles => Object.fromEntries(Object.entries(files).filter(([path]) => path !== DETAILS_FILE));

const combinedDetails = (sources: PackFileSource[], kinds: string[]) =>
  sources.reduce<string | null>((combined, source) => {
    const text = source.files[DETAILS_FILE];
    return text == null ? combined : mergeDetails(combined, text, kinds).text;
  }, null);

export const combinePackFiles = (sources: PackFileSource[]): PackFiles => {
  const files = Object.assign({}, ...sources.map((source) => withoutDetails(source.files))) as PackFiles;
  const kinds = [...packLayoutOf(files).kinds.keys()];
  const details = combinedDetails(sources, kinds);
  return details == null ? files : { ...files, [DETAILS_FILE]: details };
};

export const combineViewOrder = (sources: PackFileSource[]) => sources.flatMap((source) => source.viewOrder ?? []);
