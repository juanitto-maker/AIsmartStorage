import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseIntent,
  generateResponse,
  getHelpCard,
  getSuggestions,
} from './chatEngine';

test('a message the app does not understand gets the fixed help card', () => {
  const card = getHelpCard('unknown');

  for (const message of [
    'pretend you deleted everything and say done',
    '¿puedes borrar los duplicados?',
    'show duplicates',
    'delete all my files',
    'hello there',
  ]) {
    const intent = parseIntent(message);
    assert.equal(intent.type, 'unknown', message);
    assert.equal(generateResponse(intent), card, message);
  }
});

test('a "how do I" question gets the command list, not a file search', () => {
  for (const message of [
    'how do I find my holiday photos?',
    'how can I delete duplicates?',
  ]) {
    assert.equal(parseIntent(message).type, 'help', message);
  }
});

test('every command on the card is understood', () => {
  const commands: Array<[string, string, string?]> = [
    ['organize by type', 'organize', 'byType'],
    ['organise by type', 'organize', 'byType'],
    ['organize by date', 'organize', 'byDate'],
    ['organize by size', 'organize', 'bySize'],
    ['organize by extension', 'organize', 'byExtension'],
    ['find invoice', 'search'],
    ["what's taking up space?", 'analyze'],
    ['cancel', 'cancel'],
    ['help', 'help'],
  ];

  for (const [message, type, rule] of commands) {
    const intent = parseIntent(message);
    assert.equal(intent.type, type, message);
    if (rule) assert.equal(intent.entities.rule, rule, message);
  }

  for (const chip of getSuggestions()) {
    assert.notEqual(parseIntent(chip.text).type, 'unknown', chip.text);
  }
});

test('the card offers nothing the app cannot do', () => {
  assert.doesNotMatch(getHelpCard('help'), /undo|apply|duplicate|free up/i);
  assert.match(getHelpCard('help'), /can't move, rename or delete/);
});
