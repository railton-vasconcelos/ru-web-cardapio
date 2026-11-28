import { Cron } from 'croner';
import { loadEnv } from './config/env.js';
import { EvolutionDispatcher } from './dispatcher/evolutionClient.js';
import { dispatchDailyJob, syncWeeklyMenuJob } from './scheduler/jobs.js';
import { MenuStore } from './storage/menuStore.js';

async function main(): Promise<void> {
  const env = loadEnv();
  const store = new MenuStore(env.DATA_DIR);
  const dispatcher = new EvolutionDispatcher(env);

  const args = new Set(process.argv.slice(2));

  if (args.has('--sync-once')) {
    await syncWeeklyMenuJob(env, store, dispatcher);
    return;
  }

  if (args.has('--dispatch-once')) {
    await dispatchDailyJob(env, store, dispatcher);
    return;
  }

  console.log(`🚀 RU UFC Cardápio Service iniciado (TZ=${env.TZ}, DRY_RUN=${env.DRY_RUN})`);

  // 05:50 Seg-Sex: Sincronização do cardápio
  const syncJob = new Cron('0 50 5 * * 1-5', { timezone: env.TZ }, async () => {
    await syncWeeklyMenuJob(env, store, dispatcher);
  });

  // 06:00 Seg-Sex: Disparo diário (+ card semanal às segundas)
  const dispatchJob = new Cron('0 0 6 * * 1-5', { timezone: env.TZ }, async () => {
    await dispatchDailyJob(env, store, dispatcher);
  });

  const shutdown = (signal: string) => {
    console.log(`\n🛑 Recebido ${signal}. Encerrando agendamentos...`);
    syncJob.stop();
    dispatchJob.stop();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
