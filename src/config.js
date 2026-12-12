import { readFile } from 'node:fs/promises';

export function loadConfig(env = process.env) {
  const port = Number(env.PORT ?? 3000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port');
  }

  return {
    port,
    metaAccessToken: env.META_ACCESS_TOKEN ?? '',
    metaPhoneNumberId: env.META_PHONE_NUMBER_ID ?? '',
    metaApiVersion: env.META_API_VERSION ?? 'v22.0',
    metaVerifyToken: env.META_VERIFY_TOKEN ?? '',
    metaAppSecret: env.META_APP_SECRET ?? '',
    conversationsFile: env.CONVERSATIONS_FILE ?? './data/conversations.json',
  };
}

export async function loadEnvFile(filePath = '.env') {
  const env = { ...process.env };

  try {
    const contents = await readFile(filePath, 'utf8');
    for (const line of contents.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;

      const separator = trimmed.indexOf('=');
      if (separator < 1) continue;

      const key = trimmed.slice(0, separator).trim();
      let value = trimmed.slice(separator + 1).trim();
      if (
        value.length >= 2 &&
        ((value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'")))
      ) {
        value = value.slice(1, -1);
      }
      env[key] = value;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  return env;
}
