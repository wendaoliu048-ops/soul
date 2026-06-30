const mockReaddirSync = jest.fn();

jest.mock('fs', () => ({
  readdirSync: mockReaddirSync,
}));

describe('setupExtensions', () => {
  beforeEach(() => {
    mockReaddirSync.mockReset();
    jest.resetModules();
  });

  it('should log message when no extensions path is provided', async () => {
    jest.doMock('./config', () => ({
      extensions: { path: null },
    }));

    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    const { setupExtensions } = require('./extensions');

    await setupExtensions({}, {});

    expect(consoleSpy).toHaveBeenCalledWith('No extensions directory provided');
    consoleSpy.mockRestore();
  });

  it('should skip non-api.js files in extensions directory', async () => {
    jest.doMock('./config', () => ({
      extensions: { path: '/fake/extensions' },
    }));

    mockReaddirSync.mockReturnValue(['other.js', 'readme.md']);

    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    const { setupExtensions } = require('./extensions');

    await setupExtensions({}, {});

    expect(mockReaddirSync).toHaveBeenCalledWith('/fake/extensions');
    expect(consoleSpy).not.toHaveBeenCalledWith('API extensions loaded');
    consoleSpy.mockRestore();
  });

  it('should register GET extensions on the app', async () => {
    jest.doMock('./config', () => ({
      extensions: { path: '/fake/ext-get' },
    }));

    const mockHandler = jest.fn();
    jest.doMock(
      '/fake/ext-get/api.js',
      () => ({
        myGetEndpoint: {
          method: 'GET',
          path: '/api/custom-get',
          handler: mockHandler,
        },
      }),
      { virtual: true },
    );

    mockReaddirSync.mockReturnValue(['api.js']);

    const app = {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    };

    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    const { setupExtensions } = require('./extensions');
    await setupExtensions(app, {});

    expect(app.get).toHaveBeenCalledWith(
      '/api/custom-get',
      expect.any(Function),
    );
    expect(consoleSpy).toHaveBeenCalledWith('API extensions loaded');
    consoleSpy.mockRestore();
  });

  it('should register POST extensions on the app', async () => {
    jest.doMock('./config', () => ({
      extensions: { path: '/fake/ext-post' },
    }));

    const mockHandler = jest.fn();
    jest.doMock(
      '/fake/ext-post/api.js',
      () => ({
        myPostEndpoint: {
          method: 'POST',
          path: '/api/custom-post',
          handler: mockHandler,
        },
      }),
      { virtual: true },
    );

    mockReaddirSync.mockReturnValue(['api.js']);

    const app = {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    };

    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    const { setupExtensions } = require('./extensions');
    await setupExtensions(app, {});

    expect(app.post).toHaveBeenCalledWith('/api/custom-post', mockHandler);
    consoleSpy.mockRestore();
  });

  it('should register PUT extensions on the app', async () => {
    jest.doMock('./config', () => ({
      extensions: { path: '/fake/ext-put' },
    }));

    const mockHandler = jest.fn();
    jest.doMock(
      '/fake/ext-put/api.js',
      () => ({
        myPutEndpoint: {
          method: 'PUT',
          path: '/api/custom-put',
          handler: mockHandler,
        },
      }),
      { virtual: true },
    );

    mockReaddirSync.mockReturnValue(['api.js']);

    const app = {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    };

    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    const { setupExtensions } = require('./extensions');
    await setupExtensions(app, {});

    expect(app.put).toHaveBeenCalledWith('/api/custom-put', mockHandler);
    consoleSpy.mockRestore();
  });

  it('should register DELETE extensions on the app', async () => {
    jest.doMock('./config', () => ({
      extensions: { path: '/fake/ext-del' },
    }));

    const mockHandler = jest.fn();
    jest.doMock(
      '/fake/ext-del/api.js',
      () => ({
        myDeleteEndpoint: {
          method: 'DELETE',
          path: '/api/custom-delete',
          handler: mockHandler,
        },
      }),
      { virtual: true },
    );

    mockReaddirSync.mockReturnValue(['api.js']);

    const app = {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    };

    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    const { setupExtensions } = require('./extensions');
    await setupExtensions(app, {});

    expect(app.delete).toHaveBeenCalledWith('/api/custom-delete', mockHandler);
    consoleSpy.mockRestore();
  });

  it('should handle unknown HTTP methods gracefully', async () => {
    jest.doMock('./config', () => ({
      extensions: { path: '/fake/ext-patch' },
    }));

    jest.doMock(
      '/fake/ext-patch/api.js',
      () => ({
        myPatchEndpoint: {
          method: 'PATCH',
          path: '/api/custom-patch',
          handler: jest.fn(),
        },
      }),
      { virtual: true },
    );

    mockReaddirSync.mockReturnValue(['api.js']);

    const app = {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    };

    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    const { setupExtensions } = require('./extensions');
    await setupExtensions(app, {});

    expect(app.get).not.toHaveBeenCalled();
    expect(app.post).not.toHaveBeenCalled();
    expect(app.put).not.toHaveBeenCalled();
    expect(app.delete).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
