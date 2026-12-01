import test from 'node:test';
import assert from 'node:assert/strict';
import { policyFromOptions, policyDigest } from '../lib/policy.mjs';
import { validatePolicy, staysSubagent } from '../lib/routing.js';
import { modelOptions } from './fixtures.mjs';

const configured = { ...modelOptions, task_aliases: 'slice-builder', named_subagents: 'slice-builder, general-purpose' };

test('listed agent types stay subagents when named', () => {
  const policy = policyFromOptions(configured);
  assert.deepEqual(policy.subagents, ['slice-builder', 'general-purpose']);
  assert.equal(staysSubagent(policy, 'slice-builder'), true);
  assert.equal(staysSubagent(policy, 'Explore'), false);
});

test('an untyped named call counts as general-purpose', () => {
  assert.equal(staysSubagent(policyFromOptions(configured), undefined), true);
  assert.equal(staysSubagent(policyFromOptions({ ...modelOptions, named_subagents: 'Explore' }), undefined), false);
});

test('an empty or absent list leaves the policy and its digest unchanged', () => {
  const base = policyFromOptions(modelOptions);
  for (const value of [undefined, '', '  ,  ']) {
    const policy = policyFromOptions({ ...modelOptions, named_subagents: value });
    assert.equal('subagents' in policy, false);
    assert.equal(policyDigest(policy), policyDigest(base));
    assert.equal(staysSubagent(policy, 'general-purpose'), false);
  }
  assert.notEqual(policyDigest(policyFromOptions({ ...modelOptions, named_subagents: 'Explore' })), policyDigest(base));
});

test('malformed lists fail closed', () => {
  assert.throws(() => policyFromOptions({ ...modelOptions, named_subagents: 'fork' }), /named_subagents/);
  assert.throws(() => policyFromOptions({ ...modelOptions, named_subagents: 'agent-router:task' }), /named_subagents/);
  assert.throws(() => policyFromOptions({ ...modelOptions, named_subagents: ['Explore'] }), /comma-separated/);
  const policy = policyFromOptions(modelOptions);
  for (const subagents of [[], 'Explore', ['fork'], [1]]) {
    assert.throws(() => validatePolicy({ ...policy, subagents }), /subagents/);
  }
});
