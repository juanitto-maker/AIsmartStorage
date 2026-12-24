import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseIntent,
  generateResponse,
  getHelpCard,
  getSuggestions,
  countMatches,
} from './chatEngine';
import type { FileNode } from '../types';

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

test('a search looks for the name, not the whole sentence', () => {
  for (const message of [
    'find invoice',
    'find my invoice',
    'where is my invoice?',
    'search for the invoice.',
    'show me all my invoice',
  ]) {
    assert.equal(parseIntent(message).entities.query, 'invoice', message);
  }
  assert.equal(parseIntent('find a.txt').entities.query, 'a.txt');
  assert.equal(parseIntent('find .env').entities.query, '.env');
});

test('the match count leaves out the folders around a hit', () => {
  const node = (name: string, children?: FileNode[]): FileNode => ({
    id: name,
    name,
    path: `/${name}`,
    type: children ? 'folder' : 'file',
    size: 1,
    modifiedAt: new Date(0),
    createdAt: new Date(0),
    children,
  });
  const filtered = [node('Downloads', [node('Invoice.pdf'), node('invoices', [node('invoice-2.pdf')])])];

  assert.equal(countMatches(filtered, 'invoice'), 3);
});
