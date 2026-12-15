// One place to read environment variables. Fail fast if something required is missing.
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. Copy .env.example to .env`);
  }
  return value;
}

module.exports = {
  port: Number(process.env.PORT || 4000),
  databaseUrl: required("DATABASE_URL"),
  redisUrl: required("REDIS_URL"),
};
