import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/index.js';
import { getEnvConfig, validateMongoUriFormat } from '../src/config/env.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

let mongod;
let httpServer;
let baseUrl;

async function api(path, { method = 'GET', token = null, body = null } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== null) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  process.env.JWT_SECRET = 'resolveai_test_jwt_secret_key_32chars_min';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const app = createApp({ enableLogs: false });
  httpServer = app.listen(0);
  await new Promise((resolve) => httpServer.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
});

test.after(async () => {
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('Phase 7 Env: trims quotes and rejects angle-bracket password placeholders in MONGO_URI', () => {
  assert.match(
    validateMongoUriFormat('mongodb+srv://user:<hFgy2rqEC4CYifyh>@cluster0.zipzhrq.mongodb.net/resolveai'),
    /angle-bracket placeholders/i
  );
  assert.equal(
    validateMongoUriFormat('mongodb+srv://user:secret@cluster0.zipzhrq.mongodb.net/resolveai'),
    null
  );

  const prevUri = process.env.MONGO_URI;
  const prevSecret = process.env.JWT_SECRET;
  try {
    process.env.MONGO_URI = '  "mongodb+srv://user:pass@cluster0.zipzhrq.mongodb.net/resolveai"  ';
    process.env.JWT_SECRET = " 'super_secret_jwt_key_123456' ";
    const cfg = getEnvConfig({ requireSecrets: true });
    assert.equal(cfg.mongoUri, 'mongodb+srv://user:pass@cluster0.zipzhrq.mongodb.net/resolveai');
    assert.equal(cfg.jwtSecret, 'super_secret_jwt_key_123456');
  } finally {
    process.env.MONGO_URI = prevUri;
    process.env.JWT_SECRET = prevSecret;
  }
});

test('Phase 7 Auth: signup hashes password with bcrypt and login verifies email + bcrypt.compare', async () => {
  const email = 'Niyatee.Test@Campus.Edu';
  const password = 'Password@1821';

  const signup = await api('/api/auth/register', {
    method: 'POST',
    body: {
      campusId: 'STU2026888',
      fullName: 'Niyatee Test',
      email,
      password,
    },
  });

  assert.equal(signup.status, 201);
  assert.ok(signup.data.data.token);
  assert.equal(signup.data.data.user.email, 'niyatee.test@campus.edu');
  assert.equal(signup.data.data.user.passwordHash, undefined);

  const savedUser = await User.findOne({ email: 'niyatee.test@campus.edu' }).select('+passwordHash').lean();
  assert.ok(savedUser);
  assert.notEqual(savedUser.passwordHash, password);
  assert.equal(await bcrypt.compare(password, savedUser.passwordHash), true);

  const loginOk = await api('/api/auth/login', {
    method: 'POST',
    body: { email: '  NIYATEE.TEST@campus.edu ', password },
  });
  assert.equal(loginOk.status, 200);
  assert.ok(loginOk.data.data.token);

  const me = await api('/api/auth/me', { token: loginOk.data.data.token });
  assert.equal(me.status, 200);
  assert.equal(me.data.data.user.email, 'niyatee.test@campus.edu');

  const wrongPassword = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'niyatee.test@campus.edu', password: 'WrongPassword@1' },
  });
  assert.equal(wrongPassword.status, 401);
  assert.equal(wrongPassword.data.code, 'INVALID_CREDENTIALS');

  const unknownEmail = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'nobody@campus.edu', password },
  });
  assert.equal(unknownEmail.status, 401);
  assert.equal(unknownEmail.data.code, 'INVALID_CREDENTIALS');
});

test('Phase 7 Errors: separates MongoDB auth/connection errors (503) from invalid login credentials (401)', () => {
  const createRes = () => {
    const out = { statusCode: null, body: null };
    return {
      out,
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      },
    };
  };

  const authErr = Object.assign(new Error('bad auth : authentication failed'), {
    name: 'MongoServerError',
    code: 8000,
  });
  const res1 = createRes();
  errorHandler(authErr, {}, res1, () => {});
  assert.equal(res1.out.statusCode, 503);
  assert.equal(res1.out.body.code, 'DATABASE_AUTH_FAILED');

  const netErr = Object.assign(new Error('Server selection timed out'), {
    name: 'MongooseServerSelectionError',
  });
  const res2 = createRes();
  errorHandler(netErr, {}, res2, () => {});
  assert.equal(res2.out.statusCode, 503);
  assert.equal(res2.out.body.code, 'DATABASE_UNAVAILABLE');
});
