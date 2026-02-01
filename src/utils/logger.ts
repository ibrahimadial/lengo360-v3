const IS_DEV = import.meta.env.DEV;
const LOGGING_ENABLED = false;

export const logger = {
  log: (...args: any[]) => {
    if (IS_DEV && LOGGING_ENABLED) {
          }
  },
  error: (...args: any[]) => {
    if (IS_DEV && LOGGING_ENABLED) {
          }
  },
  warn: (...args: any[]) => {
    if (IS_DEV && LOGGING_ENABLED) {
          }
  },
  info: (...args: any[]) => {
    if (IS_DEV && LOGGING_ENABLED) {
          }
  },
  debug: (...args: any[]) => {
    if (IS_DEV && LOGGING_ENABLED) {
          }
  }
};

export default logger;
