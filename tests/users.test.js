import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { sampleUsers } from '../src/data/sampleUsers.js';

const users = '/api/v1/users';
const sample = sampleUsers[0];
let api;
beforeEach(() => { api = request(createApp({ logging: false })); });

async function create(fields = sample) {
  const { body, headers } = await api.post(users).send(fields).expect(201);
  assert.equal(headers.location, users + '/' + body.data.id);
  assert.equal(body.success, true);
  return body.data;
}

test('create normalizes text, assigns UUID and records UTC timestamps', async () => {
  const user = await create({ ...sample, name: ' Alex Morgan ', email: ' ALEX@Example.COM ' });
  assert.equal(user.name, sample.name);
  assert.equal(user.email, sample.email);
  assert.match(user.id, /^[0-9a-f-]{36}$/);
  assert.equal(new Date(user.createdAt).toISOString(), user.createdAt);
  assert.equal(user.updatedAt, user.createdAt);
});

test('read, replace, patch and delete the same resource', async () => {
  const user = await create();
  const path = users + '/' + user.id;
  assert.deepEqual((await api.get(path).expect(200)).body.data, user);
  assert.deepEqual((await api.get(users).expect(200)).body.data, [user]);
  await api.put(path).send({ age: 42 }).expect(400);
  const replaced = (await api.put(path).send(sampleUsers[1]).expect(200)).body.data;
  assert.equal(replaced.id, user.id);
  assert.equal(replaced.createdAt, user.createdAt);
  assert.equal(replaced.email, sampleUsers[1].email);
  assert.ok(replaced.updatedAt >= user.updatedAt);
  const edited = (await api.patch(path).send({ age: 42 }).expect(200)).body.data;
  assert.deepEqual(edited, { ...replaced, age: 42, updatedAt: edited.updatedAt });
  assert.equal((await api.delete(path).expect(200)).body.data.id, user.id);
  await api.get(path).expect(404);
  await api.delete(path).expect(404);
});

test('email uniqueness applies to create, PUT and PATCH', async () => {
  const first = await create();
  const second = await create(sampleUsers[1]);
  const duplicate = { ...sample, email: sample.email.toUpperCase() };
  await api.post(users).send(duplicate).expect(409);
  await api.put(users + '/' + second.id).send(duplicate).expect(409);
  await api.patch(users + '/' + second.id).send({ email: duplicate.email }).expect(409);
  await api.patch(users + '/' + first.id).send({ email: duplicate.email }).expect(200);
  assert.deepEqual((await api.get(users + '/' + second.id)).body.data, second);
});

for (const [label, change, field] of [
  ['missing name', { name: undefined }, 'name'], ['blank name', { name: '  ' }, 'name'],
  ['short name', { name: 'a' }, 'name'], ['long name', { name: 'a'.repeat(101) }, 'name'],
  ['invalid email', { email: 'bad' }, 'email'], ['numeric string', { age: '22' }, 'age'],
  ['fraction', { age: 1.5 }, 'age'], ['zero', { age: 0 }, 'age'], ['over max', { age: 121 }, 'age'],
  ['read-only ID', { id: randomUUID() }, 'id']
]) {
  test('rejects ' + label, async () => {
    const { body } = await api.post(users).send({ ...sample, ...change }).expect(400);
    assert.equal(body.success, false);
    assert.ok(body.errors.some(error => error.field === field));
    assert.equal((await api.get(users)).body.pagination.total, 0);
  });
}

test('rejects malformed JSON, excessive bodies and empty patches', async () => {
  await api.post(users).type('json').send('{').expect(400);
  await api.post(users).send({ name: 'a'.repeat(17000) }).expect(413);
  const user = await create();
  for (const body of [{}, [], { age: null }, { createdAt: 'today' }]) {
    await api.patch(users + '/' + user.id).send(body).expect(400);
  }
});

test('distinguishes invalid IDs, missing records and unknown routes', async () => {
  await api.get(users + '/invalid').expect(400);
  const path = users + '/' + randomUUID();
  await api.get(path).expect(404);
  await api.put(path).send(sample).expect(404);
  await api.patch(path).send({ age: 20 }).expect(404);
  assert.equal((await api.get('/unknown').expect(404)).body.message, 'Endpoint not found');
});

test('combines search, age range, sorting and pagination', async () => {
  for (const user of sampleUsers) await create(user);
  const { body } = await api.get(users).query({
    search: 'EXAMPLE.COM', minAge: 18, maxAge: 59, sortBy: 'age', order: 'desc', page: 2, limit: 2
  }).expect(200);
  assert.deepEqual(body.data.map(user => user.age), [29, 22]);
  assert.deepEqual(body.pagination, { page: 2, limit: 2, total: 4, totalPages: 2, hasNextPage: false, hasPreviousPage: true });
  assert.equal((await api.get(users + '/search?search=MORGAN&age=22')).body.data[0].name, sample.name);
  assert.deepEqual((await api.get(users + '?search=absent')).body.data, []);
});

test('validates list and search parameters', async () => {
  for (const query of ['page=0', 'limit=101', 'age=121', 'minAge=30&maxAge=20', 'age=17&minAge=20',
    'sortBy=other', 'order=down', 'limit=1&limit=2', 'unknown=true', 'search=%20']) {
    await api.get(users + '?' + query).expect(400);
  }
  await api.get(users + '/search').expect(400);
});

test('calculates empty and populated statistics', async () => {
  const stats = async () => (await api.get(users + '/stats').expect(200)).body.data;
  assert.deepEqual(await stats(), { total: 0, averageAge: null, minAge: null, maxAge: null,
    ageRanges: { '1-17': 0, '18-29': 0, '30-59': 0, '60-120': 0 } });
  for (const user of sampleUsers) await create(user);
  assert.deepEqual(await stats(), { total: 6, averageAge: 35, minAge: 17, maxAge: 65,
    ageRanges: { '1-17': 1, '18-29': 2, '30-59': 2, '60-120': 1 } });
});

test('serves system endpoints, documentation and the OpenAPI contract', async () => {
  await api.get('/').expect(200).expect('content-type', /html/);
  assert.equal((await api.get('/health')).body.data.status, 'up');
  assert.equal((await api.get('/api/v1')).body.data.version, '1.0.0');
  await api.get('/api-docs/').expect(200).expect(/swagger-ui/);
  await api.get('/api-docs/swagger-ui-bundle.js').expect(200);
  assert.ok((await api.get('/openapi.json')).body.paths[users + '/{id}'].patch);
});

