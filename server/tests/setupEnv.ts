// Setup necessary environment variables for tests
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.SESSION_SECRET = "test-secret";
process.env.REPLIT_DOMAINS = "test.replit.app";
process.env.REPL_ID = "test-repl-id";
