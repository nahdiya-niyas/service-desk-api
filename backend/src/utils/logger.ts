import winston from 'winston';

const { combine, timestamp, json, colorize, simple } = winston.format;

const isProduction = process.env.NODE_ENV === 'production';
const isTesting = process.env.NODE_ENV === 'test';

export const logger = winston.createLogger({
  level: isTesting ? 'warn' : 'info',
  format: isProduction
    ? combine(timestamp(), json())
    : combine(colorize(), timestamp(), simple()),
  transports: [
    new winston.transports.Console({
      silent: isTesting,
    }),
  ],
});
