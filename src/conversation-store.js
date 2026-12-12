import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export class ConversationStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.conversations = new Map();
    this.ready = this.load();
  }

  async load() {
    try {
      const contents = await readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(contents);
      this.conversations = new Map(Object.entries(parsed));
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  async get(phone) {
    await this.ready;
    return this.conversations.get(phone) ?? { state: 'menu', updatedAt: Date.now() };
  }

  async set(phone, conversation) {
    await this.ready;
    this.conversations.set(phone, {
      ...conversation,
      updatedAt: Date.now(),
    });
    await this.persist();
  }

  async persist() {
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryFile = `${this.filePath}.tmp`;
    const data = JSON.stringify(Object.fromEntries(this.conversations), null, 2);
    await writeFile(temporaryFile, data, 'utf8');
    await rename(temporaryFile, this.filePath);
  }
}
