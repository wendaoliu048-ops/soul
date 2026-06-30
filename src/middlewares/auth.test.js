jest.mock('../config', () => ({
  auth: true,
  tokenSecret: 'test-secret-for-auth-middleware',
}));

jest.mock('../utils/index', () => ({
  decodeToken: jest.fn(),
  toBoolean: jest.fn((val) => {
    if (typeof val === 'boolean') return val;
    if (val === 1 || val === '1' || val === 'true') return true;
    return false;
  }),
}));

jest.mock('../services', () => ({
  authService: {
    getPermissionByRoleIds: jest.fn(),
  },
}));

const { decodeToken } = require('../utils/index');
const { authService } = require('../services');
const { hasAccess } = require('./auth');

const createMockReq = (overrides = {}) => ({
  params: {},
  method: 'GET',
  originalUrl: '/api/tables/users/rows',
  cookies: { accessToken: 'some-token' },
  ...overrides,
});

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res;
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('hasAccess middleware', () => {
  it('should return 401 when token decoding fails', async () => {
    decodeToken.mockRejectedValue(new Error('Invalid token'));
    const req = createMockReq();
    const res = createMockRes();
    const next = jest.fn();

    await hasAccess(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.send).toHaveBeenCalledWith({
      message: 'Invalid access token',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should allow superusers to access any resource', async () => {
    decodeToken.mockResolvedValue({
      username: 'admin',
      isSuperuser: true,
    });
    const req = createMockReq();
    const res = createMockRes();
    const next = jest.fn();

    await hasAccess(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should allow access to universal access endpoints for any authenticated user', async () => {
    decodeToken.mockResolvedValue({
      username: 'regular',
      isSuperuser: false,
      roleIds: [1],
    });
    const req = createMockReq({
      originalUrl: '/api/auth/change-password',
    });
    const res = createMockRes();
    const next = jest.fn();

    await hasAccess(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('should return 403 when no table name is in params for non-superuser', async () => {
    decodeToken.mockResolvedValue({
      username: 'regular',
      isSuperuser: false,
      roleIds: [1],
    });
    const req = createMockReq({
      params: {},
      originalUrl: '/api/tables',
    });
    const res = createMockRes();
    const next = jest.fn();

    await hasAccess(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.send).toHaveBeenCalledWith({
      message: 'Not authorized',
    });
  });

  it('should return 403 when user has no permissions for the table', async () => {
    decodeToken.mockResolvedValue({
      username: 'regular',
      isSuperuser: false,
      roleIds: [1],
    });
    authService.getPermissionByRoleIds.mockReturnValue([]);

    const req = createMockReq({
      params: { name: 'users' },
    });
    const res = createMockRes();
    const next = jest.fn();

    await hasAccess(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.send).toHaveBeenCalledWith({
      message: 'Permission not defined for this role',
    });
  });

  it('should allow access when user has the correct read permission', async () => {
    decodeToken.mockResolvedValue({
      username: 'regular',
      isSuperuser: false,
      roleIds: [1],
    });
    authService.getPermissionByRoleIds.mockReturnValue([
      { table_name: 'users', read: 1, create: 0, update: 0, delete: 0 },
    ]);

    const req = createMockReq({
      params: { name: 'users' },
      method: 'GET',
    });
    const res = createMockRes();
    const next = jest.fn();

    await hasAccess(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('should return 403 when user lacks the specific HTTP method permission', async () => {
    decodeToken.mockResolvedValue({
      username: 'regular',
      isSuperuser: false,
      roleIds: [1],
    });
    authService.getPermissionByRoleIds.mockReturnValue([
      { table_name: 'users', read: 0, create: 0, update: 0, delete: 0 },
    ]);

    const req = createMockReq({
      params: { name: 'users' },
      method: 'GET',
    });
    const res = createMockRes();
    const next = jest.fn();

    await hasAccess(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.send).toHaveBeenCalledWith({
      message: 'Not authorized',
    });
  });

  it('should allow access when permission exists in one of multiple roles', async () => {
    decodeToken.mockResolvedValue({
      username: 'regular',
      isSuperuser: false,
      roleIds: [1, 2],
    });
    authService.getPermissionByRoleIds.mockReturnValue([
      { table_name: 'users', read: 0, create: 0, update: 0, delete: 0 },
      { table_name: 'users', read: 1, create: 0, update: 0, delete: 0 },
    ]);

    const req = createMockReq({
      params: { name: 'users' },
      method: 'GET',
    });
    const res = createMockRes();
    const next = jest.fn();

    await hasAccess(req, res, next);

    expect(next).toHaveBeenCalled();
  });
});

describe('hasAccess middleware when auth is disabled', () => {
  beforeEach(() => {
    const config = require('../config');
    config.auth = false;
  });

  afterEach(() => {
    const config = require('../config');
    config.auth = true;
  });

  it('should call next() without checking token when auth is disabled', async () => {
    const req = createMockReq();
    const res = createMockRes();
    const next = jest.fn();

    await hasAccess(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(decodeToken).not.toHaveBeenCalled();
  });
});
