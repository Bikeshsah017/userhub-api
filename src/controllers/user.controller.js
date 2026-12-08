import { send } from '../utils/ApiResponse.js';

export function userController(service) {
  return {
    create(req, res) {
      const user = service.create(req.body);
      res.location(req.baseUrl + '/' + user.id);
      send(res, 'User created successfully', user, 201);
    },
    list(req, res) {
      const { users, pagination } = service.list(req.query);
      send(res, 'Users retrieved', users, 200, { pagination });
    },
    get(req, res) { send(res, 'User retrieved', service.get(req.params.id)); },
    update(req, res) { send(res, 'User updated', service.update(req.params.id, req.body)); },
    remove(req, res) {
      service.remove(req.params.id);
      send(res, 'User deleted', { id: req.params.id });
    },
    stats(req, res) { send(res, 'User statistics', service.stats()); }
  };
}
