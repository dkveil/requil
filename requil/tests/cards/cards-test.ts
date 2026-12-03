import { bundleChecks } from './bundle-checks';
import { expanderChecks } from './expander-checks';
import { geometryChecks } from './layout-checks';

export const main = async () => [...expanderChecks(), ...bundleChecks(), ...geometryChecks()];
