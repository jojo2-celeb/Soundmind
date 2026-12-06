const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const db = require('../src/config/db');

test('admin recovery and password changes use the recovery key and current password without MFA', async () => {
  const originalQuery = db.query;
  const originalRecoveryKey = process.env.ADMIN_RECOVERY_KEY;
  const recoveryKey = 'test-only-recovery-key-with-more-than-32-characters';
  process.env.ADMIN_RECOVERY_KEY = recoveryKey;
  const state = {
    id: 1,
    name: 'Admin',
    email: 'old@example.com',
    passwordHash: await bcrypt.hash('old-secure-password-123', 4),
    hasAdmin: true
  };
  db.query = async (sql, params = []) => {
    if (sql.startsWith('SELECT u.id FROM users u JOIN roles r')) {
      return [state.hasAdmin ? [{ id: state.id }] : [], []];
    }
    if (sql.startsWith('SELECT id FROM users WHERE email=? AND id<>?')) return [[], []];
    if (sql.startsWith('UPDATE users SET email=?,password_hash=? WHERE id=?')) {
      [state.email, state.passwordHash] = params;
      return [{ affectedRows: 1 }, []];
    }
    if (sql.startsWith('SELECT u.id,u.password_hash FROM users u')) {
      return params[0] === state.id
        ? [[{ id: state.id, password_hash: state.passwordHash }], []]
        : [[], []];
    }
    if (sql.startsWith('UPDATE users SET password_hash=? WHERE id=?')) {
      [state.passwordHash] = params;
      return [{ affectedRows: 1 }, []];
    }
    if (sql.startsWith('SELECT u.id,u.name,u.email,u.password_hash,r.name AS role')) {
      if (params[0] !== state.email) return [[], []];
      return [[{
        id: state.id,
        name: state.name,
        email: state.email,
        password_hash: state.passwordHash,
        role: 'admin'
      }], []];
    }
    throw new Error(`Unexpected database query: ${sql}`);
  };

  const app = express();
  app.use(express.json());
  app.use(session({ secret: 'test-session-secret', resave: false, saveUninitialized: false }));
  app.use('/api', require('../src/routes/api'));
  const server = app.listen(0);

  try {
    await new Promise(resolve => server.once('listening', resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
    let cookie = '';
    const request = async (path, body) => {
      const response = await fetch(`${baseUrl}${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(cookie ? { Cookie: cookie } : {})
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
      });
      const setCookie = response.headers.get('set-cookie');
      if (setCookie) cookie = setCookie.split(';')[0];
      return response;
    };
    const credentials = {
      recoveryKey,
      newEmail: 'NewAdmin@example.com',
      newPassword: 'new-secure-password-123',
      confirmPassword: 'new-secure-password-123'
    };

    let response = await request('/auth/admin-recovery', { ...credentials, recoveryKey: 'incorrect-key' });
    assert.equal(response.status, 401);
    assert.equal(state.email, 'old@example.com');

    response = await request('/auth/admin-recovery', credentials);
    assert.equal(response.status, 200);
    assert.equal(state.email, 'newadmin@example.com');
    assert.equal(await bcrypt.compare(credentials.newPassword, state.passwordHash), true);

    response = await request('/auth/login', {
      email: state.email,
      password: 'incorrect-password'
    });
    assert.equal(response.status, 401);

    response = await request('/auth/login', {
      email: state.email,
      password: credentials.newPassword
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).user.role, 'admin');
    assert.equal((await (await request('/auth/me')).json()).user.role, 'admin');

    const changedPassword = 'another-secure-password-456';
    const passwordChange = {
      currentPassword: credentials.newPassword,
      newPassword: changedPassword,
      confirmPassword: changedPassword
    };
    response = await request('/auth/admin-password', {
      ...passwordChange,
      currentPassword: 'incorrect-password'
    });
    assert.equal(response.status, 401);

    response = await request('/auth/admin-password', passwordChange);
    assert.equal(response.status, 200);
    assert.equal(await bcrypt.compare(changedPassword, state.passwordHash), true);
    assert.equal((await (await request('/auth/me')).json()).user, null);

    response = await request('/auth/login', {
      email: state.email,
      password: changedPassword
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).user.role, 'admin');
  } finally {
    await new Promise(resolve => server.close(resolve));
    db.query = originalQuery;
    if (originalRecoveryKey === undefined) delete process.env.ADMIN_RECOVERY_KEY;
    else process.env.ADMIN_RECOVERY_KEY = originalRecoveryKey;
  }
});
