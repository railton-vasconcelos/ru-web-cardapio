import fs from 'node:fs/promises';
import path from 'node:path';
import writeFileAtomic from 'write-file-atomic';
import { WeeklyMenuSchema, type WeeklyMenu } from '../types/menu.js';

export class MenuStore {
  private readonly latestPath: string;
  private readonly weeksDir: string;

  constructor(private readonly dataDir: string) {
    this.latestPath = path.join(dataDir, 'latest.json');
    this.weeksDir = path.join(dataDir, 'weeks');
  }

  private async ensureDirs(): Promise<void> {
    await fs.mkdir(this.weeksDir, { recursive: true });
  }

  async saveWeeklyMenu(menu: WeeklyMenu): Promise<void> {
    const validated = WeeklyMenuSchema.parse(menu);
    await this.ensureDirs();

    const weekPath = path.join(this.weeksDir, `${validated.weekId}.json`);
    const payload = JSON.stringify(validated, null, 2);

    await writeFileAtomic(weekPath, payload, { encoding: 'utf8' });
    await writeFileAtomic(this.latestPath, payload, { encoding: 'utf8' });
  }

  async loadLatestMenu(): Promise<WeeklyMenu | null> {
    try {
      const raw = await fs.readFile(this.latestPath, 'utf8');
      return WeeklyMenuSchema.parse(JSON.parse(raw));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  }

  async markLatestAsStale(): Promise<WeeklyMenu | null> {
    const existing = await this.loadLatestMenu();
    if (!existing) return null;

    const updated: WeeklyMenu = { ...existing, stale: true };
    await this.saveWeeklyMenu(updated);
    return updated;
  }
}
