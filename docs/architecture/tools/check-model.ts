#!/usr/bin/env bun
// Semantic checks over the actual export, independent of the DSL source text.
import { readFileSync } from 'node:fs';
const exported = JSON.parse(readFileSync(Bun.argv[2]!, 'utf8'));
const projects = Array.isArray(exported) ? exported : [exported];
const model = projects.find(project => project.projectId === 'demerzel-current');
function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
assert(model, 'Missing demerzel-current project');
const views = model.views;
for (const id of ['index', 'containers', 'core_components']) assert(views[id]?.nodes.length, `Missing ${id}`);
let steps = 0;
for (let i = 1; i <= 7; i++) {
  const id = `uc_dmz_0${i}`;
  const view = views[id];
  assert(view?.title.includes(`UC-DMZ-0${i}`) && view.flow?.length, `Missing numbered use case ${id}`);
  for (const step of view.flow) {
    const edge = view.edges.find((edge: { id: string }) => edge.id === step);
    assert(edge && ['sync', 'async', 'data-flow'].includes(edge.kind), `${id}/${step} is untyped`);
    steps++;
  }
}
const boundary = views.containers.nodes.find((node: { id: string }) => node.id === 'demerzel');
assert(boundary?.children.length && boundary.color === 'boundary' && boundary.style.border === 'dashed' && boundary.style.opacity === 15, 'Missing dashed system boundary');
assert(views.containers.notation.nodes.some((entry: { title: string }) => entry.title === 'System boundary (dashed group)'), 'Missing shared boundary notation');
type NotationEntry = { title: string; color: string; kinds: string[] };
const coreBoundary = views.core_components.nodes.find((node: { id: string }) => node.id === 'demerzel.core');
assert(coreBoundary?.children.length && coreBoundary.color === 'boundary' && coreBoundary.style.border === 'dashed' && coreBoundary.style.opacity === 15, 'Missing dashed Core container boundary');
const coreKey = (views.core_components.notation?.nodes ?? []).filter((entry: NotationEntry) => entry.color === 'boundary');
assert(coreKey.some((entry: NotationEntry) => entry.kinds.includes('container') && entry.title.startsWith('Container boundary')), 'core_components lacks the Core container-boundary notation entry');
assert(coreKey.some((entry: NotationEntry) => entry.kinds.includes('system') && entry.title === 'System boundary (dashed group)'), 'core_components lacks the system-boundary notation entry');
for (const view of Object.values(views) as any[]) {
  if (!view.nodes.length) continue;
  assert(view.notation?.nodes.length, `${view.id} has no legend`);
  for (const node of view.nodes) {
    if (node.kind === 'system' && node.children.length) assert(node.color === 'boundary' && node.style.border === 'dashed' && node.style.opacity === 15, `${view.id}/${node.id} is a solid parent system`);
    if (node.kind === 'external-system') assert(node.style.border === 'dashed' && node.technology?.includes('External'), `${node.id} lacks external cues`);
    if (node.kind === 'container' && !node.children.length) assert(node.shape === 'rectangle' && node.notation === 'Container', `${node.id} has unexpected container notation`);
  }
}
console.log(`PASS: context, containers, Core components, seven use cases and ${steps} typed steps; legends and external cues.`);
