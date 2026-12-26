import * as dotenv from 'dotenv';

dotenv.config({ quiet: true });

function read(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name} (see .env.example)`);
  }
  return value;
}

export const env = Object.freeze({
  envName: read('ENV_NAME', 'local'),
  baseUrl: read('BASE_URL', 'http://localhost:3000'),
  /** When true, Playwright starts the Next.js app itself (local runs and CI). */
  startServer: read('START_SERVER', 'true') === 'true',
  issueTrackerUrl: read('ISSUE_TRACKER_URL', 'https://jira.example.com/browse'),
  tmsUrl: read('TMS_URL', 'https://tms.example.com/case'),
});
