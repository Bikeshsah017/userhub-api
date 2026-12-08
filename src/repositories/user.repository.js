export class UserRepository {
  #users = [];

  all() { return this.#users.slice(); }
  byId(id) { return this.#users.find(user => user.id === id); }
  byEmail(email) { return this.#users.find(user => user.email === email); }

  insert(user) {
    this.#users.push(user);
    return user;
  }

  update(id, changes) {
    const index = this.#users.findIndex(user => user.id === id);
    if (index < 0) return undefined;
    this.#users[index] = { ...this.#users[index], ...changes };
    return this.#users[index];
  }

  delete(id) {
    const index = this.#users.findIndex(user => user.id === id);
    if (index < 0) return false;
    this.#users.splice(index, 1);
    return true;
  }
}
