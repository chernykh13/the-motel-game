const http = require('node:http');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { Pool } = require('pg');

const scrypt = promisify(crypto.scrypt);
const PORT = Number(process.env.PORT || 10000);
const JWT_SECRET = process.env.JWT_SECRET || '';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const DATABASE_URL = process.env.DATABASE_URL || '';
const ALLOWED_GAMES = new Set(['the-motel', 'little-farm']);
const TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
const pool = new Pool({ connectionString: DATABASE_URL, max: 5, idleTimeoutMillis: 30000 });

if (!JWT_SECRET || JWT_SECRET.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters.');
if (!/^\\d{6}$/.test(ADMIN_TOKEN)) throw new Error('ADMIN_TOKEN must contain exactly 6 digits.');
if (!DATABASE_URL) throw new Error('DATABASE_URL is required.');

const rateBuckets = new Map();

function json(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer'
  });
  res.end(body);
}
function fail(res, status, message) { json(res, status, { error: message }); }
function timingSafeTextEqual(a, b) {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
function rateLimit(req, res, bucket, limit = 12, windowMs = 60000) {
  const key = bucket + ':' + (req.socket.remoteAddress || 'unknown');
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.until <= now) {
    rateBuckets.set(key, { count: 1, until: now + windowMs });
    return true;
  }
  entry.count += 1;
  if (entry.count <= limit) return true;
  res.setHeader('retry-after', String(Math.ceil((entry.until - now) / 1000)));
  fail(res, 429, 'Слишком много запросов. Попробуй немного позже.');
  return false;
}
async function readBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk.toString('utf8');
    if (Buffer.byteLength(raw) > 32768) throw Object.assign(new Error('Слишком большой запрос.'), { status: 413 });
  }
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch {
    throw Object.assign(new Error('Некорректный JSON.'), { status: 400 });
  }
}
function base64url(value) { return Buffer.from(value).toString('base64url'); }
function signToken(payload) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64url(JSON.stringify(payload));
  const content = header + '.' + body;
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(content).digest('base64url');
  return content + '.' + signature;
}
function verifyToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const content = parts[0] + '.' + parts[1];
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(content).digest();
  let actual;
  try { actual = Buffer.from(parts[2], 'base64url'); } catch { return null; }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (!payload.sub || !Number.isInteger(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch { return null; }
}
function bearer(req) {
  const value = String(req.headers.authorization || '');
  return value.startsWith('Bearer ') ? value.slice(7).trim() : '';
}
async function requireUser(req, res) {
  const payload = verifyToken(bearer(req));
  if (!payload) {
    fail(res, 401, 'Сессия истекла. Войди в аккаунт ещё раз.');
    return null;
  }
  const result = await pool.query('SELECT id, username, display_name FROM users WHERE id = $1', [payload.sub]);
  if (!result.rowCount) {
    fail(res, 401, 'Аккаунт не найден. Войди снова.');
    return null;
  }
  return result.rows[0];
}
function requireAdmin(req, res) {
  if (!rateLimit(req, res, 'admin', 5, 60000)) return false;
  if (!timingSafeTextEqual(bearer(req), ADMIN_TOKEN)) {
    fail(res, 403, 'Недостаточно прав для управления доступом.');
    return false;
  }
  return true;
}
async function passwordHash(password) {
  const salt = crypto.randomBytes(16);
  const derived = await scrypt(password, salt, 64);
  return 'scrypt$' + salt.toString('hex') + '$' + Buffer.from(derived).toString('hex');
}
async function passwordMatches(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  try {
    const expected = Buffer.from(parts[2], 'hex');
    const actual = Buffer.from(await scrypt(password, Buffer.from(parts[1], 'hex'), expected.length));
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch { return false; }
}
function issueToken(user) {
  const now = Math.floor(Date.now() / 1000);
  return signToken({ sub: user.id, username: user.username, iat: now, exp: now + TOKEN_TTL_SECONDS });
}
async function transaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}
async function migrate() {
  const statements = [
    'CREATE TABLE IF NOT EXISTS users (id uuid PRIMARY KEY, username varchar(32) NOT NULL UNIQUE, display_name varchar(48) NOT NULL, password_hash text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())',
    "CREATE TABLE IF NOT EXISTS access_requests (id bigserial PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, status varchar(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','granted','denied','revoked')), requested_at timestamptz NOT NULL DEFAULT now(), resolved_at timestamptz)",
    'CREATE INDEX IF NOT EXISTS access_requests_user_requested_idx ON access_requests(user_id, requested_at DESC)',
    'CREATE TABLE IF NOT EXISTS entitlements (user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, game_id varchar(64) NOT NULL, granted_at timestamptz NOT NULL DEFAULT now(), revoked_at timestamptz, PRIMARY KEY (user_id, game_id))',
    'CREATE TABLE IF NOT EXISTS notifications (id bigserial PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, type varchar(32) NOT NULL, title varchar(120) NOT NULL, body varchar(500) NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), read_at timestamptz)',
    'CREATE INDEX IF NOT EXISTS notifications_unread_idx ON notifications(user_id, created_at DESC) WHERE read_at IS NULL',
    'CREATE TABLE IF NOT EXISTS launch_tickets (token_hash char(64) PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, game_id varchar(64) NOT NULL, expires_at timestamptz NOT NULL, used_at timestamptz, created_at timestamptz NOT NULL DEFAULT now())',
    'CREATE INDEX IF NOT EXISTS launch_tickets_expiry_idx ON launch_tickets(expires_at)'
  ];
  for (const statement of statements) await pool.query(statement);
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const method = req.method || 'GET';
  const route = url.pathname;

  if (method === 'GET' && route === '/health') {
    await pool.query('SELECT 1');
    return json(res, 200, { ok: true, service: 'PLAYDECK Access API' });
  }

  if (method === 'POST' && route === '/v1/auth/register') {
    if (!rateLimit(req, res, 'register', 6, 3600000)) return;
    const body = await readBody(req);
    const username = String(body.username || '').trim().toLowerCase();
    const displayName = String(body.displayName || username).trim().slice(0, 48);
    const password = String(body.password || '');
    if (!/^[a-z0-9_]{3,24}$/.test(username)) return fail(res, 400, 'Логин: от 3 до 24 символов, только латиница, цифры и _.');
    if (password.length < 8 || password.length > 128) return fail(res, 400, 'Пароль должен содержать от 8 до 128 символов.');
    if (displayName.length < 1) return fail(res, 400, 'Укажи отображаемое имя.');
    const hash = await passwordHash(password);
    const id = crypto.randomUUID();
    try {
      await transaction(async client => {
        await client.query('INSERT INTO users (id, username, display_name, password_hash) VALUES ($1,$2,$3,$4)', [id, username, displayName, hash]);
        await client.query("INSERT INTO access_requests (user_id, status) VALUES ($1, 'pending')", [id]);
      });
    } catch (error) {
      if (error.code === '23505') return fail(res, 409, 'Такой логин уже занят.');
      throw error;
    }
    const user = { id, username, display_name: displayName };
    return json(res, 201, { token: issueToken(user), user: { id, username, displayName }, access: { status: 'pending', gameIds: [] } });
  }

  if (method === 'POST' && route === '/v1/auth/login') {
    if (!rateLimit(req, res, 'login', 12, 3600000)) return;
    const body = await readBody(req);
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    const result = await pool.query('SELECT id, username, display_name, password_hash FROM users WHERE username = $1', [username]);
    const user = result.rows[0];
    if (!user || !(await passwordMatches(password, user.password_hash))) return fail(res, 401, 'Неверный логин или пароль.');
    return json(res, 200, { token: issueToken(user), user: { id: user.id, username: user.username, displayName: user.display_name } });
  }

  if (method === 'GET' && route === '/v1/me') {
    const user = await requireUser(req, res);
    if (!user) return;
    const [grants, request, notifications] = await Promise.all([
      pool.query('SELECT game_id FROM entitlements WHERE user_id = $1 AND revoked_at IS NULL ORDER BY game_id', [user.id]),
      pool.query('SELECT status FROM access_requests WHERE user_id = $1 ORDER BY requested_at DESC LIMIT 1', [user.id]),
      pool.query('SELECT id, type, title, body, created_at FROM notifications WHERE user_id = $1 AND read_at IS NULL ORDER BY created_at ASC LIMIT 50', [user.id])
    ]);
    if (notifications.rowCount) await pool.query('UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL', [user.id]);
    const gameIds = grants.rows.map(row => row.game_id);
    const requestStatus = request.rows[0] ? request.rows[0].status : 'none';
    return json(res, 200, {
      user: { id: user.id, username: user.username, displayName: user.display_name },
      access: { status: gameIds.length ? 'granted' : requestStatus, gameIds },
      notifications: notifications.rows
    });
  }

  if (method === 'POST' && route === '/v1/access/request') {
    const user = await requireUser(req, res);
    if (!user) return;
    const [grants, pending] = await Promise.all([
      pool.query('SELECT 1 FROM entitlements WHERE user_id = $1 AND revoked_at IS NULL LIMIT 1', [user.id]),
      pool.query("SELECT 1 FROM access_requests WHERE user_id = $1 AND status = 'pending' LIMIT 1", [user.id])
    ]);
    if (grants.rowCount) return fail(res, 409, 'У тебя уже есть доступ хотя бы к одной игре.');
    if (!pending.rowCount) await pool.query("INSERT INTO access_requests (user_id, status) VALUES ($1, 'pending')", [user.id]);
    return json(res, 200, { requested: true, status: 'pending' });
  }

  if (method === 'GET' && route === '/v1/admin/users') {
    if (!requireAdmin(req, res)) return;
    const result = await pool.query(
      'SELECT u.id, u.username, u.display_name, u.created_at, ' +
      '(SELECT ar.status FROM access_requests ar WHERE ar.user_id = u.id ORDER BY ar.requested_at DESC LIMIT 1) AS request_status, ' +
      '(SELECT ar.requested_at FROM access_requests ar WHERE ar.user_id = u.id ORDER BY ar.requested_at DESC LIMIT 1) AS requested_at, ' +
      "COALESCE(array_agg(e.game_id) FILTER (WHERE e.revoked_at IS NULL AND e.game_id IS NOT NULL), ARRAY[]::varchar[]) AS game_ids " +
      'FROM users u LEFT JOIN entitlements e ON e.user_id = u.id GROUP BY u.id ORDER BY u.created_at DESC LIMIT 200'
    );
    return json(res, 200, { users: result.rows.map(row => ({
      id: row.id, username: row.username, displayName: row.display_name,
      createdAt: row.created_at, requestStatus: row.request_status || 'none',
      requestedAt: row.requested_at, gameIds: row.game_ids || []
    })) });
  }

  const grantMatch = route.match(/^\/v1\/admin\/users\/([0-9a-f-]{36})\/grants$/i);
  if (method === 'POST' && grantMatch) {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req);
    const gameIds = [...new Set(Array.isArray(body.gameIds) ? body.gameIds : [])];
    if (!gameIds.length || gameIds.some(id => !ALLOWED_GAMES.has(id))) return fail(res, 400, 'Выбери хотя бы одну игру из каталога.');
    const userId = grantMatch[1];
    const userResult = await pool.query('SELECT id FROM users WHERE id = $1', [userId]);
    if (!userResult.rowCount) return fail(res, 404, 'Пользователь не найден.');
    await transaction(async client => {
      await client.query('UPDATE entitlements SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [userId]);
      for (const gameId of gameIds) {
        await client.query(
          'INSERT INTO entitlements (user_id, game_id, granted_at, revoked_at) VALUES ($1,$2,now(),NULL) ' +
          'ON CONFLICT (user_id, game_id) DO UPDATE SET granted_at = now(), revoked_at = NULL',
          [userId, gameId]
        );
      }
      await client.query("UPDATE access_requests SET status = 'granted', resolved_at = now() WHERE user_id = $1 AND status = 'pending'", [userId]);
      const labels = gameIds.map(id => id === 'the-motel' ? 'THE MOTEL' : 'LITTLE FARM').join(', ');
      await client.query(
        "INSERT INTO notifications (user_id, type, title, body) VALUES ($1,'access_granted','Доступ открыт',$2)",
        [userId, 'Тебе открыт доступ к играм: ' + labels + '. Теперь их можно установить и запускать в PLAYDECK.']
      );
    });
    return json(res, 200, { granted: true, gameIds });
  }

  const revokeMatch = route.match(/^\/v1\/admin\/users\/([0-9a-f-]{36})\/revoke$/i);
  if (method === 'POST' && revokeMatch) {
    if (!requireAdmin(req, res)) return;
    const body = await readBody(req);
    const gameId = body.gameId ? String(body.gameId) : null;
    if (gameId && !ALLOWED_GAMES.has(gameId)) return fail(res, 400, 'Неизвестная игра.');
    const userId = revokeMatch[1];
    const userResult = await pool.query('SELECT id FROM users WHERE id = $1', [userId]);
    if (!userResult.rowCount) return fail(res, 404, 'Пользователь не найден.');
    const result = gameId
      ? await pool.query('UPDATE entitlements SET revoked_at = now() WHERE user_id = $1 AND game_id = $2 AND revoked_at IS NULL RETURNING game_id', [userId, gameId])
      : await pool.query('UPDATE entitlements SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL RETURNING game_id', [userId]);
    if (!result.rowCount) return fail(res, 409, 'Активных разрешений для отзыва нет.');
    await pool.query(
      "INSERT INTO notifications (user_id, type, title, body) VALUES ($1,'access_revoked','Доступ изменён',$2)",
      [userId, gameId ? 'Доступ к ' + (gameId === 'the-motel' ? 'THE MOTEL' : 'LITTLE FARM') + ' отозван.' : 'Доступ ко всем играм отозван.']
    );
    const remaining = await pool.query('SELECT 1 FROM entitlements WHERE user_id = $1 AND revoked_at IS NULL LIMIT 1', [userId]);
    if (!remaining.rowCount) await pool.query("INSERT INTO access_requests (user_id, status, resolved_at) VALUES ($1,'revoked',now())", [userId]);
    return json(res, 200, { revoked: true, gameIds: result.rows.map(row => row.game_id) });
  }

  if (method === 'POST' && route === '/v1/launch-tickets') {
    const user = await requireUser(req, res);
    if (!user) return;
    const body = await readBody(req);
    const gameId = String(body.gameId || '');
    if (!ALLOWED_GAMES.has(gameId)) return fail(res, 400, 'Неизвестная игра.');
    const grant = await pool.query('SELECT 1 FROM entitlements WHERE user_id = $1 AND game_id = $2 AND revoked_at IS NULL', [user.id, gameId]);
    if (!grant.rowCount) return fail(res, 403, 'У тебя нет разрешения на запуск этой игры.');
    const ticket = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(ticket).digest('hex');
    await pool.query("INSERT INTO launch_tickets (token_hash, user_id, game_id, expires_at) VALUES ($1,$2,$3,now() + interval '90 seconds')", [tokenHash, user.id, gameId]);
    return json(res, 200, { ticket, gameId, expiresIn: 90 });
  }

  if (method === 'POST' && route === '/v1/launch-tickets/consume') {
    const body = await readBody(req);
    const ticket = String(body.ticket || '');
    const gameId = String(body.gameId || '');
    if (!/^[a-f0-9]{64}$/i.test(ticket) || !ALLOWED_GAMES.has(gameId)) return fail(res, 400, 'Недействительный билет запуска.');
    const tokenHash = crypto.createHash('sha256').update(ticket).digest('hex');
    const accepted = await transaction(async client => {
      const result = await client.query(
        'SELECT user_id, game_id FROM launch_tickets WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now() FOR UPDATE',
        [tokenHash]
      );
      if (!result.rowCount || result.rows[0].game_id !== gameId) return false;
      const grant = await client.query('SELECT 1 FROM entitlements WHERE user_id = $1 AND game_id = $2 AND revoked_at IS NULL', [result.rows[0].user_id, gameId]);
      if (!grant.rowCount) return false;
      await client.query('UPDATE launch_tickets SET used_at = now() WHERE token_hash = $1', [tokenHash]);
      return true;
    });
    if (!accepted) return fail(res, 403, 'Билет запуска недействителен, истёк или доступ отозван.');
    return json(res, 200, { allowed: true, gameId });
  }

  return fail(res, 404, 'Маршрут не найден.');
}

const server = http.createServer(async (req, res) => {
  try { await handle(req, res); }
  catch (error) {
    console.error('[PLAYDECK Access API]', error);
    if (!res.headersSent) fail(res, error.status || 500, error.status ? error.message : 'Внутренняя ошибка сервера.');
    else res.destroy();
  }
});

migrate().then(async () => {
  await pool.query('SELECT 1');
  server.listen(PORT, '0.0.0.0', () => console.log('PLAYDECK Access API listening on ' + PORT));
}).catch(error => {
  console.error('PLAYDECK Access API startup failed:', error);
  process.exit(1);
});

process.on('SIGTERM', async () => {
  server.close();
  await pool.end();
});
