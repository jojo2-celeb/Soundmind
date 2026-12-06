const test = require('node:test');
const assert = require('node:assert/strict');
const { requiredString, validEmail, positiveInt } = require('../src/utils/validation');

test('requiredString trims valid text', () => assert.equal(requiredString('  SoundMind  ','Name'),'SoundMind'));
test('requiredString rejects empty text', () => assert.throws(() => requiredString(' ','Name')));
test('validEmail checks basic email format', () => { assert.equal(validEmail('hello@example.com'),true); assert.equal(validEmail('not-an-email'),false); });
test('positiveInt accepts positive whole numbers', () => assert.equal(positiveInt('3'),3));
test('positiveInt rejects zero', () => assert.throws(() => positiveInt(0)));
