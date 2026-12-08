import { randomUUID } from 'node:crypto';

export function createUser(fields) {
  const timestamp = new Date().toISOString();
  return { id: randomUUID(), ...fields, createdAt: timestamp, updatedAt: timestamp };
}
