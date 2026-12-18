import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLineDiff,
  detectLanguage,
  isValidFirestoreId,
  normalizeAnalysisResult,
  parseJsonSafely,
} from './codeAnalysis';

test('detectLanguage identifies Python, JavaScript, TypeScript, Java, and C++', () => {
  assert.equal(detectLanguage('def greet(name):\n    print("Hello", name)'), 'python');
  assert.equal(detectLanguage('const total = items.reduce((a, b) => a + b, 0); console.log(total);'), 'javascript');
  assert.equal(detectLanguage('interface User { name: string; age: number; }'), 'typescript');
  assert.equal(detectLanguage('public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hi");\n  }\n}'), 'java');
  assert.equal(detectLanguage('#include <iostream>\nint main() { std::cout << "hi"; }'), 'cpp');
});

test('parseJsonSafely strips markdown fences and parses valid JSON', () => {
  const fenced = '```json\n{"language":"python","hasError":true}\n```';
  const parsed = parseJsonSafely<{ language: string; hasError: boolean }>(fenced);
  assert.equal(parsed.language, 'python');
  assert.equal(parsed.hasError, true);
});

test('parseJsonSafely throws on completely invalid payloads', () => {
  assert.throws(() => parseJsonSafely('not json at all'), /Malformed JSON/);
});

test('normalizeAnalysisResult fills missing fields cleanly and clamps errorType', () => {
  const res = normalizeAnalysisResult({
    language: 'Python',
    hasError: true,
    errorType: 'Syntax',
    errorLines: [2, -1, 'bad'],
    expectedOutput: '  2\n4\n6  ',
    dryRunFixed: [
      { step: 1, line: 1, variables: { x: 10 }, output: '10', note: 'sets x' },
      { step: 2, line: 2, variables: [{ name: 'y', value: '20' }], output: '', note: 'sets y' },
    ],
  });
  assert.equal(res.language, 'python');
  assert.equal(res.hasError, true);
  assert.equal(res.errorType, 'Syntax');
  assert.deepEqual(res.errorLines, [2]);
  assert.equal(res.expectedOutput, '2\n4\n6');
  assert.equal(res.dryRunFixed.length, 2);
  assert.equal(res.dryRunFixed[0].variables.x, '10');
  assert.equal(res.dryRunFixed[1].variables.y, '20');
  assert.ok(res.suggestedFollowups.length > 0);
});

test('computeLineDiff produces accurate removed, added, and unchanged lines', () => {
  const oldCode = 'let sum = 0;\nfor (let i = 0; i <= 3; i++) {\n  sum += i;\n}';
  const newCode = 'let sum = 0;\nfor (let i = 0; i < 3; i++) {\n  sum += i;\n}';
  const diff = computeLineDiff(oldCode, newCode);
  assert.equal(diff.filter((d) => d.type === 'removed').length, 1);
  assert.equal(diff.filter((d) => d.type === 'added').length, 1);
  assert.equal(diff.filter((d) => d.type === 'unchanged').length, 3);
  assert.equal(diff.find((d) => d.type === 'removed')?.content, 'for (let i = 0; i <= 3; i++) {');
  assert.equal(diff.find((d) => d.type === 'added')?.content, 'for (let i = 0; i < 3; i++) {');
});

test('isValidFirestoreId enforces strict safe document ID pattern', () => {
  assert.equal(isValidFirestoreId('doubt_abc-123'), true);
  assert.equal(isValidFirestoreId('bad/id'), false);
  assert.equal(isValidFirestoreId(''), false);
  assert.equal(isValidFirestoreId('a'.repeat(129)), false);
});
