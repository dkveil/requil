import type { PackItem, PackPlan as PackPlanData } from '@core/model';
import { describePackIncludes, describePackTabGroups } from '@core/packs';
import { PackPlanGroup } from './pack-plan-group';
import { PackPlanLines } from './pack-plan-lines';

type PackPlanProps = { plan: PackPlanData | null };

const planNote = (plan: PackPlanData) => {
  if (plan.ready) return `${plan.files.length} files will be written.`;
  if (plan.missing.length) return 'Add the missing kinds to the project first.';
  return 'Nothing was written. Tick “Skip what is already in the project” to add the rest.';
};

export const PackPlan = ({ plan }: PackPlanProps) => {
  if (!plan) return <p className="bp-pack-plan bp-pack-plan-loading">Preparing the plan…</p>;
  const missing = plan.missing.map((id): PackItem => ({ type: 'kind', id }));
  return (
    <section className="bp-pack-plan" aria-live="polite" data-bp-pack-ready={plan.ready}>
      <PackPlanGroup title="Missing in the project" items={missing} tone="problem" />
      <PackPlanGroup title={plan.ready ? 'Skipped, already in the project' : 'Already in the project'} items={plan.conflicts} tone={plan.ready ? undefined : 'problem'} />
      <PackPlanLines title="Includes" lines={describePackIncludes(plan)} />
      <PackPlanGroup title={plan.ready ? 'Will add' : 'Would add'} items={plan.added} />
      <PackPlanLines title="Tab groups" lines={describePackTabGroups(plan)} />
      <p className={plan.ready ? 'bp-pack-plan-files' : 'bp-pack-plan-refusal'}>{planNote(plan)}</p>
    </section>
  );
};
