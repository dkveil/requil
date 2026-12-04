export type PaletteItem = {
  id: string;
  title: string;
  detail: string;
  meta: string;
  run: () => void;
  runAlt?: () => void;
};

export type PaletteGroup = { id: string; title: string; items: PaletteItem[] };
