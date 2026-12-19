// Loaded with --import before any test file. Sets the env vars the server
// needs so we don't rely on a real .env in CI.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-do-not-use-in-production';
process.env.SEED_PASSWORD = 'seed-pass-123';
process.env.APP_TIMEZONE = 'Asia/Karachi';
process.env.PORT = '0';
