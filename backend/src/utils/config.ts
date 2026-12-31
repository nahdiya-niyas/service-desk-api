function required(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optional(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

export const config = {
  port: parseInt(optional('PORT', '3000'), 10),
  nodeEnv: optional('NODE_ENV', 'development'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: optional('JWT_EXPIRES_IN', '8h'),
  databaseUrl: required('DATABASE_URL'),
  version: optional('npm_package_version', '1.0.0'),
  gitCommitSha: optional('GIT_COMMIT_SHA', 'unknown'),
  imageTag: optional('IMAGE_TAG', ''),
};
