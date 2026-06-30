const { EventEmitter } = require('events');

jest.mock('ws', () => {
  const { EventEmitter } = require('events');
  class MockWebSocketServer extends EventEmitter {
    constructor() {
      super();
    }
  }
  return { WebSocketServer: MockWebSocketServer };
});

jest.mock('./db/index', () => {
  const prepareResult = {
    get: jest.fn(),
  };
  return {
    prepare: jest.fn(() => prepareResult),
    _prepareResult: prepareResult,
  };
});

const db = require('./db/index');
const { wss, websocketSubscribers } = require('./websocket');

const createMockWs = () => {
  const ws = new EventEmitter();
  ws.send = jest.fn();
  ws.close = jest.fn();
  return ws;
};

beforeEach(() => {
  websocketSubscribers.clear();
  jest.clearAllMocks();
});

describe('WebSocket Server', () => {
  it('should close connection if path does not start with /ws', () => {
    const ws = createMockWs();
    const request = { url: '/other/path' };

    wss.emit('connection', ws, request);

    expect(ws.close).toHaveBeenCalled();
    expect(ws.send).not.toHaveBeenCalled();
  });

  it('should close connection and send error if table does not exist', () => {
    db._prepareResult.get.mockReturnValue(null);
    const ws = createMockWs();
    const request = { url: '/ws/tables/nonexistent' };

    wss.emit('connection', ws, request);

    expect(ws.send).toHaveBeenCalledWith(
      JSON.stringify({ message: 'Table nonexistent does not exist' }),
    );
    expect(ws.close).toHaveBeenCalled();
  });

  it('should close connection and send error message on db error', () => {
    db.prepare.mockImplementationOnce(() => {
      return {
        get: () => {
          throw new Error('DB error');
        },
      };
    });
    const ws = createMockWs();
    const request = { url: '/ws/tables/sometable' };

    wss.emit('connection', ws, request);

    expect(ws.send).toHaveBeenCalledWith(
      JSON.stringify({ message: 'DB error' }),
    );
    expect(ws.close).toHaveBeenCalled();
  });

  it('should subscribe to an existing table and send confirmation', () => {
    db._prepareResult.get.mockReturnValue({ name: 'users' });
    const ws = createMockWs();
    const request = { url: '/ws/tables/users' };

    wss.emit('connection', ws, request);

    expect(ws.send).toHaveBeenCalledWith(
      JSON.stringify({ message: 'Subscribed to table "users"' }),
    );
    expect(ws.close).not.toHaveBeenCalled();
    expect(websocketSubscribers.has('users')).toBe(true);
    expect(websocketSubscribers.get('users').size).toBe(1);
  });

  it('should add multiple subscribers to the same table', () => {
    db._prepareResult.get.mockReturnValue({ name: 'users' });
    const ws1 = createMockWs();
    const ws2 = createMockWs();
    const request1 = { url: '/ws/tables/users' };
    const request2 = { url: '/ws/tables/users?_schema=id,name' };

    wss.emit('connection', ws1, request1);
    wss.emit('connection', ws2, request2);

    expect(websocketSubscribers.get('users').size).toBe(2);
  });

  it('should remove subscriber on ws close', () => {
    db._prepareResult.get.mockReturnValue({ name: 'users' });
    const ws = createMockWs();
    const request = { url: '/ws/tables/users' };

    wss.emit('connection', ws, request);
    expect(websocketSubscribers.get('users').size).toBe(1);

    ws.emit('close');
    expect(websocketSubscribers.get('users').size).toBe(0);
  });

  it('should handle incoming messages without error', () => {
    db._prepareResult.get.mockReturnValue({ name: 'users' });
    const ws = createMockWs();
    const request = { url: '/ws/tables/users' };
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

    wss.emit('connection', ws, request);
    ws.emit('message', 'hello');

    expect(consoleSpy).toHaveBeenCalledWith('received: %s', 'hello');
    consoleSpy.mockRestore();
  });

  it('should parse query params and store them with the subscriber', () => {
    db._prepareResult.get.mockReturnValue({ name: 'users' });
    const ws = createMockWs();
    const request = { url: '/ws/tables/users?_schema=id,name' };

    wss.emit('connection', ws, request);

    const subscribers = Array.from(websocketSubscribers.get('users'));
    expect(subscribers[0].params.get('_schema')).toBe('id,name');
  });
});
