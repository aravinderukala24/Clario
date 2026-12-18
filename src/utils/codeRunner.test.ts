import test from 'node:test';
import assert from 'node:assert/strict';
import { getRunnerSupport, getUnsupportedLanguageMessage } from './codeRunner';

test('getRunnerSupport classifies javascript, python, and unsupported languages', () => {
  assert.equal(getRunnerSupport('JavaScript'), 'javascript');
  assert.equal(getRunnerSupport('js'), 'javascript');
  assert.equal(getRunnerSupport('Python'), 'python');
  assert.equal(getRunnerSupport('py'), 'python');
  assert.equal(getRunnerSupport('cpp'), 'unsupported');
  assert.equal(getRunnerSupport('java'), 'unsupported');
});

test('getUnsupportedLanguageMessage produces friendly beginner guidance', () => {
  const msg = getUnsupportedLanguageMessage('java');
  assert.ok(msg.includes('Java'));
  assert.ok(msg.includes('Dry Run'));
});
