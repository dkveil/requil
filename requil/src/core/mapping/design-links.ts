import { code } from '@core/agent-docs/markdown-table';
import { urlFieldsOfBundle } from '@core/data';
import type { Bundle } from '@core/model';

import { numbered } from './mapping-rules';
import type { MappingCommands } from './mapping.types';

const DESIGN_SERVER = 'the Figma MCP server';

export const designLinkLines = (bundle: Bundle, commands: MappingCommands): string[] => {
  const fields = urlFieldsOfBundle(bundle).map(({ kind, field }) => code(`${kind}.${field}`));
  if (!fields.length) return [];
  return [
    `The project keeps design links in ${code('url')} fields: ${fields.join(', ')}. Connecting ${DESIGN_SERVER} is the recommended setup for mapping.`,
    numbered([
      `Connect ${DESIGN_SERVER} if it is not connected: with it you can open a linked frame and compare the mockup with the code you map.`,
      `When you map a screen or route that has a design frame, write the frame URL into its field: ${code(`${commands.entitySet} <kind/id> --set <field>=<frame URL>`)}.`,
      `When the server is not available, carry on without it and say in your report that the designs were not checked.`,
    ]),
  ];
};
