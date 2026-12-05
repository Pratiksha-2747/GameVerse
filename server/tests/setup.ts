process.env.NODE_ENV = "test";
process.env.PORT = "4000";
process.env.DATABASE_URL =
  "postgresql://gameverse:gameverse_dev_password@localhost:5432/gameverse?schema=public";
process.env.CLIENT_ORIGIN = "http://localhost:5173";
process.env.JWT_ACCESS_SECRET = "test-access-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
