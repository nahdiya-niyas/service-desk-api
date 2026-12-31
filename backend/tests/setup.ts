// Set required env vars before any module loads
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-that-is-long-enough';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_EXPIRES_IN = '1h';
