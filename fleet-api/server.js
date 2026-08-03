/**
 * Fleet Management API
 * Built on top of json-server + a thin Express layer for:
 *  - Username/password login (JWT issuance)
 *  - Role-based access control (admin / expert)
 *  - Custom search & filter on /vehicles and /users
 *
 * See API-DOCUMENTATION.md for the full contract.
 */

const path = require('path');
const jsonServer = require('json-server');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
const JWT_EXPIRES_IN = '8h';

const server = jsonServer.create();
const router = jsonServer.router(path.join(__dirname, 'db.json'));
const middlewares = jsonServer.defaults({ noCors: false });

server.use(middlewares);

// Allow browsers (CORS) to read custom response headers such as pagination total.
// Without this, fetch/XHR in the browser silently hides X-Total-Count.
server.use((req, res, next) => {
  res.setHeader('Access-Control-Expose-Headers', 'X-Total-Count');
  next();
});

server.use(jsonServer.bodyParser); // parses JSON body into req.body


// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getDb() {
  return router.db; // lowdb instance backing db.json
}

function sanitizeUser(user) {
  if (!user) return user;
  const { password, ...safe } = user;
  return safe;
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role, fullName: user.fullName },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function extractToken(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme === 'Bearer' && token) return token;
  return null;
}

/** Requires a valid token, attaches req.user, otherwise 401 */
function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ message: 'توکن احراز هویت ارسال نشده است.' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'توکن نامعتبر یا منقضی شده است.' });
  }
}

/** Requires req.user to already be set (via requireAuth) and have role=admin */
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'ابتدا وارد سامانه شوید.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'دسترسی غیرمجاز. این عملیات مخصوص مدیر سامانه است.' });
  }
  return next();
}

function paginate(list, query) {
  let result = [...list];

  // sort
  if (query._sort) {
    const order = (query._order || 'asc').toLowerCase() === 'desc' ? -1 : 1;
    const field = query._sort;
    result.sort((a, b) => {
      if (a[field] < b[field]) return -1 * order;
      if (a[field] > b[field]) return 1 * order;
      return 0;
    });
  }

  const total = result.length;

  // pagination
  if (query._page) {
    const page = Math.max(parseInt(query._page, 10) || 1, 1);
    const limit = Math.max(parseInt(query._limit, 10) || 10, 1);
    const start = (page - 1) * limit;
    result = result.slice(start, start + limit);
  }

  return { result, total };
}

// ---------------------------------------------------------------------------
// Public route: login (no auth required)
// ---------------------------------------------------------------------------

server.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ message: 'نام کاربری و گذرواژه الزامی است.' });
  }

  const user = getDb().get('users').find({ username }).value();

  if (!user || !user.isActive || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ message: 'نام کاربری یا گذرواژه اشتباه است.' });
  }

  const token = signToken(user);
  return res.status(200).json({ token, user: sanitizeUser(user) });
});

// Everything below /api requires a valid token
server.use('/api', (req, res, next) => {
  if (req.path === '/login') return next();
  return requireAuth(req, res, next);
});

server.get('/api/me', (req, res) => {
  const user = getDb().get('users').find({ id: req.user.id }).value();
  if (!user) return res.status(404).json({ message: 'کاربر یافت نشد.' });
  return res.json(sanitizeUser(user));
});

// ---------------------------------------------------------------------------
// Users management — admin only, all methods
// ---------------------------------------------------------------------------

server.use('/api/users', requireAdmin);

server.get('/api/users', (req, res) => {
  const { search, role, ...rest } = req.query;
  let list = getDb().get('users').value();

  if (search) {
    const term = String(search).toLowerCase();
    list = list.filter(
      (u) =>
        u.username.toLowerCase().includes(term) ||
        (u.fullName || '').toLowerCase().includes(term)
    );
  }

  if (role) {
    list = list.filter((u) => u.role === role);
  }

  const { result, total } = paginate(list, rest);
  res.setHeader('X-Total-Count', total);
  return res.json(result.map(sanitizeUser));
});

server.post('/api/users', (req, res) => {
  const { username, password, fullName, role, isActive } = req.body || {};

  if (!username || !password || !fullName || !role) {
    return res.status(400).json({ message: 'تمامی فیلدهای الزامی را وارد کنید.' });
  }
  if (!['admin', 'expert'].includes(role)) {
    return res.status(400).json({ message: 'نقش کاربر نامعتبر است.' });
  }
  const exists = getDb().get('users').find({ username }).value();
  if (exists) {
    return res.status(409).json({ message: 'این نام کاربری قبلاً ثبت شده است.' });
  }

  const users = getDb().get('users');
  const nextId = (getDb().get('users').value().reduce((max, u) => Math.max(max, u.id), 0)) + 1;
  const newUser = {
    id: nextId,
    username,
    password: bcrypt.hashSync(password, 10),
    fullName,
    role,
    isActive: isActive !== undefined ? !!isActive : true,
    createdAt: new Date().toISOString(),
  };
  users.push(newUser).write();
  return res.status(201).json(sanitizeUser(newUser));
});

function updateUserHandler(req, res) {
  const id = Number(req.params.id);
  const existing = getDb().get('users').find({ id }).value();
  if (!existing) return res.status(404).json({ message: 'کاربر یافت نشد.' });

  const { username, password, fullName, role, isActive } = req.body || {};
  if (role && !['admin', 'expert'].includes(role)) {
    return res.status(400).json({ message: 'نقش کاربر نامعتبر است.' });
  }
  if (username && username !== existing.username) {
    const dup = getDb().get('users').find({ username }).value();
    if (dup) return res.status(409).json({ message: 'این نام کاربری قبلاً ثبت شده است.' });
  }

  const updated = {
    ...existing,
    username: username ?? existing.username,
    fullName: fullName ?? existing.fullName,
    role: role ?? existing.role,
    isActive: isActive !== undefined ? !!isActive : existing.isActive,
    password: password ? bcrypt.hashSync(password, 10) : existing.password,
  };

  getDb().get('users').find({ id }).assign(updated).write();
  return res.json(sanitizeUser(updated));
}

server.put('/api/users/:id', updateUserHandler);
server.patch('/api/users/:id', updateUserHandler);

server.delete('/api/users/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = getDb().get('users').find({ id }).value();
  if (!existing) return res.status(404).json({ message: 'کاربر یافت نشد.' });

  if (req.user.id === id) {
    return res.status(400).json({ message: 'شما نمی‌توانید حساب کاربری خودتان را حذف کنید.' });
  }

  getDb().get('users').remove({ id }).write();
  return res.status(204).end();
});

// ---------------------------------------------------------------------------
// Vehicles — read for any authenticated user, write for admin only
// ---------------------------------------------------------------------------

server.use('/api/vehicles', (req, res, next) => {
  if (req.method === 'GET') return next();
  return requireAdmin(req, res, next);
});

server.get('/api/vehicles', (req, res) => {
  const { search, status, organization, vehicleCode, ...rest } = req.query;
  let list = getDb().get('vehicles').value();

  if (search) {
    const term = String(search).toLowerCase();
    list = list.filter(
      (v) =>
        v.vehicleCode.toLowerCase().includes(term) ||
        v.organization.toLowerCase().includes(term) ||
        (v.plateNumber || '').toLowerCase().includes(term)
    );
  }
  if (vehicleCode) {
    const term = String(vehicleCode).toLowerCase();
    list = list.filter((v) => v.vehicleCode.toLowerCase().includes(term));
  }
  if (organization) {
    const term = String(organization).toLowerCase();
    list = list.filter((v) => v.organization.toLowerCase().includes(term));
  }
  if (status) {
    const statuses = String(status).split(',');
    list = list.filter((v) => statuses.includes(v.status));
  }

  const { result, total } = paginate(list, rest);
  res.setHeader('X-Total-Count', total);
  return res.json(result);
});

server.post('/api/vehicles', (req, res) => {
  const {
    vehicleCode, plateNumber, organization, vehicleType,
    vehicleUsage, status, gpsSimNumber, position,
  } = req.body || {};

  if (!vehicleCode || !plateNumber || !organization || !vehicleType || !vehicleUsage || !status || !position) {
    return res.status(400).json({ message: 'تمامی فیلدهای الزامی (شامل موقعیت جغرافیایی) را وارد کنید.' });
  }
  if (typeof position.lat !== 'number' || typeof position.lng !== 'number') {
    return res.status(400).json({ message: 'موقعیت جغرافیایی نامعتبر است.' });
  }

  const dup = getDb().get('vehicles').find({ vehicleCode }).value();
  if (dup) return res.status(409).json({ message: 'این کد خودرو قبلاً ثبت شده است.' });

  const vehicles = getDb().get('vehicles');
  const nextId = (getDb().get('vehicles').value().reduce((max, v) => Math.max(max, v.id), 0)) + 1;
  const newVehicle = {
    id: nextId,
    vehicleCode,
    plateNumber,
    organization,
    vehicleType,
    vehicleUsage,
    status,
    gpsSimNumber: gpsSimNumber || '',
    position,
    lastUpdate: new Date().toISOString(),
  };
  vehicles.push(newVehicle).write();
  return res.status(201).json(newVehicle);
});

function updateVehicleHandler(req, res) {
  const id = Number(req.params.id);
  const existing = getDb().get('vehicles').find({ id }).value();
  if (!existing) return res.status(404).json({ message: 'خودرو یافت نشد.' });

  const body = req.body || {};
  if (body.vehicleCode && body.vehicleCode !== existing.vehicleCode) {
    const dup = getDb().get('vehicles').find({ vehicleCode: body.vehicleCode }).value();
    if (dup) return res.status(409).json({ message: 'این کد خودرو قبلاً ثبت شده است.' });
  }
  if (body.position && (typeof body.position.lat !== 'number' || typeof body.position.lng !== 'number')) {
    return res.status(400).json({ message: 'موقعیت جغرافیایی نامعتبر است.' });
  }

  const updated = {
    ...existing,
    ...body,
    id: existing.id,
    lastUpdate: new Date().toISOString(),
  };
  getDb().get('vehicles').find({ id }).assign(updated).write();
  return res.json(updated);
}

server.put('/api/vehicles/:id', updateVehicleHandler);
server.patch('/api/vehicles/:id', updateVehicleHandler);

server.delete('/api/vehicles/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = getDb().get('vehicles').find({ id }).value();
  if (!existing) return res.status(404).json({ message: 'خودرو یافت نشد.' });

  getDb().get('vehicles').remove({ id }).write();
  return res.status(204).end();
});

// ---------------------------------------------------------------------------
// Lookup collections (read for any authenticated user)
// ---------------------------------------------------------------------------

server.get('/api/organizations', (req, res) => res.json(getDb().get('organizations').value()));
server.get('/api/vehicleTypes', (req, res) => res.json(getDb().get('vehicleTypes').value()));
server.get('/api/vehicleUsages', (req, res) => res.json(getDb().get('vehicleUsages').value()));
server.get('/api/vehicleStatuses', (req, res) => res.json(getDb().get('vehicleStatuses').value()));
server.get('/api/roles', (req, res) => res.json(getDb().get('roles').value()));

// ---------------------------------------------------------------------------
// Fallback to the default json-server router for anything not overridden
// (keeps GET /api/vehicles/:id, GET /api/users/:id, etc. working for free)
// ---------------------------------------------------------------------------

server.use('/api', router);

server.listen(PORT, () => {
  console.log(`Fleet API running at http://localhost:${PORT}/api`);
});
