import Dexie, { type Table } from 'dexie';
import type { OfflineDraft } from '../types';

class CivicPulseDB extends Dexie {
  drafts!: Table<OfflineDraft, number>;

  constructor() {
    super('CivicPulseDB');
    this.version(1).stores({
      drafts: '++id, localUuid, syncStatus, createdAt'
    });
  }
}

export const db = new CivicPulseDB();
