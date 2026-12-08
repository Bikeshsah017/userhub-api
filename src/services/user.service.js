import { createUser } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';

export class UserService {
  constructor(repository) { this.repository = repository; }

  get(id) {
    const user = this.repository.byId(id);
    if (!user) throw new ApiError(404, 'User not found');
    return user;
  }

  checkEmail(email, id) {
    const existing = this.repository.byEmail(email);
    if (existing && existing.id !== id) {
      throw new ApiError(409, 'Email already exists', [{ field: 'email', message: 'Choose a unique email' }]);
    }
  }

  create(fields) {
    this.checkEmail(fields.email);
    return this.repository.insert(createUser(fields));
  }

  update(id, fields) {
    this.get(id);
    if (fields.email !== undefined) this.checkEmail(fields.email, id);
    return this.repository.update(id, { ...fields, updatedAt: new Date().toISOString() });
  }

  remove(id) {
    this.get(id);
    this.repository.delete(id);
  }

  list({ search = '', age, minAge = 1, maxAge = 120, sortBy = 'createdAt', order = 'asc', page = 1, limit = 10 }) {
    const term = search.trim().toLowerCase();
    const matches = this.repository.all().filter(user =>
      (user.name.toLowerCase().includes(term) || user.email.includes(term)) &&
      user.age >= +minAge && user.age <= +maxAge && (age === undefined || user.age === +age));
    matches.sort((a, b) => {
      const difference = sortBy === 'age' ? a.age - b.age : a[sortBy].localeCompare(b[sortBy]);
      return order === 'asc' ? difference : -difference;
    });
    const total = matches.length;
    const totalPages = Math.ceil(total / limit);
    const start = (+page - 1) * +limit;
    return {
      users: matches.slice(start, start + +limit),
      pagination: { page: +page, limit: +limit, total, totalPages, hasNextPage: +page < totalPages,
        hasPreviousPage: totalPages > 0 && +page > 1 }
    };
  }

  stats() {
    const users = this.repository.all();
    const ageRanges = { '1-17': 0, '18-29': 0, '30-59': 0, '60-120': 0 };
    let sum = 0, minAge = null, maxAge = null;
    for (const { age } of users) {
      sum += age;
      minAge = minAge === null ? age : Math.min(minAge, age);
      maxAge = maxAge === null ? age : Math.max(maxAge, age);
      const range = age < 18 ? '1-17' : age < 30 ? '18-29' : age < 60 ? '30-59' : '60-120';
      ageRanges[range]++;
    }
    return { total: users.length, averageAge: users.length ? sum / users.length : null, minAge, maxAge, ageRanges };
  }
}
