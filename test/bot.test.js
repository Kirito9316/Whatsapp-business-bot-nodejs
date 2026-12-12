import test from 'node:test';
import assert from 'node:assert/strict';
import { createBot } from '../src/bot.js';

function createHarness() {
  const calls = [];
  const api = {
    sendText: async (...args) => calls.push(['text', ...args]),
    sendButtons: async (...args) => calls.push(['buttons', ...args]),
    sendList: async (...args) => calls.push(['list', ...args]),
  };
  const values = new Map();
  const store = {
    get: async (phone) => values.get(phone) ?? { state: 'menu' },
    set: async (phone, value) => values.set(phone, value),
  };
  return { bot: createBot(api, store), calls, values };
}

test('hola muestra el menú principal', async () => {
  const { bot, calls } = createHarness();
  await bot.handleMessage({ phone: '5210000000000', type: 'text', text: 'hola' });

  assert.equal(calls[0][0], 'buttons');
  assert.equal(calls[0][1], '5210000000000');
});

test('selección de ventas solicita datos', async () => {
  const { bot, calls, values } = createHarness();
  await bot.handleMessage({
    phone: '5210000000000',
    type: 'interactive',
    id: 'sales',
    text: 'Ventas',
  });

  assert.equal(values.get('5210000000000').state, 'awaiting_sales');
  assert.equal(calls[0][0], 'text');
});

test('respuesta de ventas registra el lead y deriva a asesor', async () => {
  const { bot, calls, values } = createHarness();
  await bot.handleMessage({
    phone: '5210000000000',
    type: 'interactive',
    id: 'sales',
    text: 'Ventas',
  });
  await bot.handleMessage({
    phone: '5210000000000',
    type: 'text',
    text: 'Acme - CRM',
  });

  assert.equal(values.get('5210000000000').state, 'human_handoff');
  assert.equal(values.get('5210000000000').lead, 'Acme - CRM');
  assert.equal(calls[1][0], 'text');
});
