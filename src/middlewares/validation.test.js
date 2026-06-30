const Joi = require('joi');
const { validator, customValidator } = require('./validation');

const testSchema = Joi.object({
  body: Joi.object({
    name: Joi.string().required(),
  }).required(),
  params: Joi.object().required(),
  query: Joi.object().required(),
  cookies: Joi.object().required(),
});

describe('validator middleware', () => {
  let mockReq;
  let mockRes;
  let mockNext;

  beforeEach(() => {
    mockReq = {
      body: {},
      params: {},
      query: {},
      cookies: {},
    };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    mockNext = jest.fn();
  });

  it('should call next() when validation passes', () => {
    mockReq.body = { name: 'test' };

    const middleware = validator(testSchema);
    middleware(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalled();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('should set validated values on req after successful validation', () => {
    mockReq.body = { name: 'test' };

    const middleware = validator(testSchema);
    middleware(mockReq, mockRes, mockNext);

    expect(mockReq.body).toEqual({ name: 'test' });
    expect(mockReq.params).toEqual({});
    expect(mockReq.query).toEqual({});
    expect(mockReq.cookies).toEqual({});
  });

  it('should return 400 with error details when validation fails', () => {
    mockReq.body = {};

    const middleware = validator(testSchema);
    middleware(mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.any(String),
        error: expect.any(Array),
      }),
    );
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should include validation error message in response', () => {
    mockReq.body = {};

    const middleware = validator(testSchema);
    middleware(mockReq, mockRes, mockNext);

    const response = mockRes.json.mock.calls[0][0];
    expect(response.message).toContain('is required');
  });
});

describe('customValidator', () => {
  it('should return errorStatus false when validation passes', () => {
    const req = {
      body: { name: 'test' },
      params: {},
      query: {},
      cookies: {},
    };

    const validate = customValidator(testSchema);
    const result = validate(req);

    expect(result.errorStatus).toBe(false);
    expect(result.message).toBe('');
    expect(result.error).toBe('');
  });

  it('should return errorStatus true with error details when validation fails', () => {
    const req = {
      body: {},
      params: {},
      query: {},
      cookies: {},
    };

    const validate = customValidator(testSchema);
    const result = validate(req);

    expect(result.errorStatus).toBe(true);
    expect(result.message).toContain('is required');
    expect(result.error).toEqual(expect.any(Array));
  });

  it('should validate with complex schemas', () => {
    const complexSchema = Joi.object({
      body: Joi.object({
        fields: Joi.object({
          username: Joi.string().required(),
          password: Joi.string().min(8).required(),
        }).required(),
      }).required(),
      params: Joi.object().required(),
      query: Joi.object().required(),
      cookies: Joi.object().required(),
    });

    const req = {
      body: {
        fields: {
          username: 'testuser',
          password: 'short',
        },
      },
      params: {},
      query: {},
      cookies: {},
    };

    const validate = customValidator(complexSchema);
    const result = validate(req);

    expect(result.errorStatus).toBe(true);
    expect(result.message).toContain('password');
  });
});
