import { buildBundle } from '@core/bundle';
import { collectArea, planAreaConcept, resolveAreaMember, type AreaConceptRequest } from '@core/concepts';
import type { Bundle } from '@core/model';
import { ADMIN_TREE, AREA_FILES, AREA_TREE, type AreaStep } from './area-sample';
import type { Check } from './sample-project';
import { STAGED_FILES } from './staged-sample';

const kidsOf = (step: AreaStep) => step.kids ?? [];

const isScope = (step: AreaStep) => !!step.scope;

const areaOf = (bundle: Bundle, tree: AreaStep): Omit<AreaConceptRequest, 'name'> => {
  const { members } = collectArea({ entry: tree, childrenOf: kidsOf, isBoundary: isScope });
  const toMember = (step: AreaStep) => resolveAreaMember(bundle, { kind: 'step', id: step.id, when: step.when });
  return { entry: toMember(tree), members: members.map(toMember) };
};

const checkCollect = (): Check[] => {
  const scoped = collectArea({ entry: AREA_TREE, childrenOf: kidsOf, isBoundary: isScope });
  const whole = collectArea({ entry: AREA_TREE, childrenOf: kidsOf });
  return [
    { label: 'collectArea: stops at a nested scope start and lists it', ok: scoped.members.map((step) => step.id).join(',') === 'shop,cart' && scoped.nested.map((step) => step.id).join(',') === 'pay' },
    { label: 'collectArea: without boundaries takes the whole branch', ok: whole.members.map((step) => step.id).join(',') === 'shop,cart,pay,receipt' && !whole.nested.length },
  ];
};

const checkNewSwitch = (): Check[] => {
  const bundle = buildBundle(AREA_FILES, '');
  const result = planAreaConcept(bundle, { name: 'Shop flow', ...areaOf(bundle, AREA_TREE), fields: { summary: ' ', columns: '' } });
  const plan = result.plan;
  return [
    { label: 'planAreaConcept: no condition on the first step creates a switch with a slug id', ok: plan?.areaSwitch.isNew === true && plan.areaSwitch.id === 'shop-flow', detail: JSON.stringify(plan?.areaSwitch) },
    { label: 'planAreaConcept: the new switch takes name and default from switches.yaml, blank fields dropped', ok: JSON.stringify(plan?.newSwitch?.data) === '{"name":"Shop flow","default":true}', detail: JSON.stringify(plan?.newSwitch) },
    { label: 'planAreaConcept: switches used inside the area join, the nested area does not', ok: plan?.features.join(',') === 'shop-flow,export' && plan.joined.map((item) => item.name).join(',') === 'Export', detail: JSON.stringify(plan?.features) },
    { label: 'planAreaConcept: a joining switch of another concept moves', ok: plan?.moves.map((move) => `${move.id}<${move.conceptId}`).join(',') === 'export<core', detail: JSON.stringify(plan?.moves) },
    { label: 'planAreaConcept: step count and a new concept named after the area', ok: plan?.stepCount === 2 && plan.concept.isNew && plan.concept.name === 'Shop flow' && !plan.stage },
  ];
};

const checkExistingSwitch = (): Check[] => {
  const bundle = buildBundle(AREA_FILES, '');
  const result = planAreaConcept(bundle, { name: 'Administration', ...areaOf(bundle, ADMIN_TREE) });
  const plan = result.plan;
  return [
    { label: 'planAreaConcept: an existing condition is reused, nothing is created', ok: plan?.areaSwitch.isNew === false && plan.areaSwitch.id === 'search' && !plan.newSwitch, detail: JSON.stringify(plan?.areaSwitch) },
    { label: 'planAreaConcept: an unknown switch on a node inside is ignored', ok: plan?.features.join(',') === 'search', detail: JSON.stringify(plan?.features) },
  ];
};

const checkTargets = (): Check[] => {
  const bundle = buildBundle({ ...STAGED_FILES, ...Object.fromEntries(Object.entries(AREA_FILES).filter(([file]) => file.startsWith('entities/step') || file === 'kinds/step.yaml')) }, '');
  const library = bundle.concepts.find((concept) => concept.id === 'library');
  const firstStage = library?.stages?.[0];
  const intoStage = planAreaConcept(bundle, { name: 'Administration', ...areaOf(bundle, ADMIN_TREE), target: { concept: 'library', stage: library?.stages?.[1]?.id } }).plan;
  const newStage = planAreaConcept(bundle, { name: 'Shop flow', ...areaOf(bundle, AREA_TREE), target: { concept: 'library', newStage: 'Sprint 3' } }).plan;
  const stageOf = (id: string) => intoStage?.stages?.find((stage) => stage.features.includes(id))?.id ?? '';
  return [
    { label: 'target: an existing concept keeps its features and adds the area', ok: !!intoStage && !intoStage.concept.isNew && intoStage.features.length === (library?.features.length ?? 0), detail: JSON.stringify(intoStage?.features) },
    {
      label: 'target: a switch moves into the chosen stage and leaves its old stage',
      ok: stageOf('search') === library?.stages?.[1]?.id && !!firstStage?.features.includes('search') && intoStage?.restaged[0]?.fromStage === firstStage?.name,
      detail: JSON.stringify(intoStage?.stages),
    },
    { label: 'target: a new stage goes at the end with the area switches', ok: newStage?.stage?.isNew === true && newStage.stage.id === 'sprint-3' && newStage.stages?.at(-1)?.features.join(',') === 'shop-flow,export', detail: JSON.stringify(newStage?.stages) },
  ];
};

const checkRefusals = (): Check[] => {
  const bundle = buildBundle(AREA_FILES, '');
  const area = areaOf(bundle, AREA_TREE);
  const without = buildBundle(Object.fromEntries(Object.entries(AREA_FILES).filter(([file]) => file !== 'switches.yaml')), '');
  const refused = {
    noSwitches: planAreaConcept(without, { name: 'Shop', ...areaOf(without, AREA_TREE) }),
    noName: planAreaConcept(bundle, { name: '  ', ...area }),
    notEntity: planAreaConcept(bundle, { name: 'Shop', ...area, entry: { kind: 'step', id: 'virtual', when: '', isEntity: false } }),
    unknownCondition: planAreaConcept(bundle, { name: 'Audit', ...areaOf(bundle, { id: 'audit', when: 'ghost' }) }),
    unknownConcept: planAreaConcept(bundle, { name: 'Shop', ...area, target: { concept: 'nope' } }),
    unknownStage: planAreaConcept(bundle, { name: 'Shop', ...area, target: { concept: 'core', stage: 'nope' } }),
    both: planAreaConcept(bundle, { name: 'Shop', ...area, target: { concept: 'core', conceptName: 'Other' } }),
    blankStage: planAreaConcept(bundle, { name: 'Shop', ...area, target: { newStage: ' ' } }),
  };
  return Object.entries(refused).map(([name, result]) => ({ label: `planAreaConcept refuses: ${name}`, ok: result.plan == null && !!result.error, detail: JSON.stringify(result) }));
};

export const areaCoreChecks = async (): Promise<Check[]> => [...checkCollect(), ...checkNewSwitch(), ...checkExistingSwitch(), ...checkTargets(), ...checkRefusals()];
