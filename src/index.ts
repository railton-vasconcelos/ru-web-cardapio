import { Cron } from 'croner';
import { loadEnv } from './config/env.js';
import { EvolutionDispatcher } from './dispatcher/evolutionClient.js';
import { dispatchDailyJob, retryPendingDispatchJob, syncWeeklyMenuJob } from './scheduler/jobs.js';
import { createRuHttpServer } from './server/httpServer.js';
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

  // Servidor HTTP JSON para o app web/PWA (/ru)
  const httpServer = env.HTTP_ENABLED
    ? createRuHttpServer({ env, store, dispatcher })
    : null;

  if (httpServer) {
    httpServer.listen(env.PORT, '0.0.0.0', () => {
      console.log(`🌐 API HTTP escutando em http://0.0.0.0:${env.PORT}`);
    });
  }

  // 05:50 Seg-Sex: Sincronização do cardápio
  const syncJob = new Cron('0 50 5 * * 1-5', { timezone: env.TZ }, async () => {
    await syncWeeklyMenuJob(env, store, dispatcher);
  });

  // 06:00 Seg-Sex: Disparo diário (+ card semanal às segundas)
  const dispatchJob = new Cron('0 0 6 * * 1-5', { timezone: env.TZ }, async () => {
    await dispatchDailyJob(env, store, dispatcher);
  });

  // A cada 20 min (06:20–20:40): reenvia o que ficou pendente por falta de publicação
  const retryJob = new Cron(
    '0 */20 6-20 * * 1-5',
    { timezone: env.TZ, protect: true },
    async () => {
      // 06:00 pertence ao disparo diário
      const hhmm = new Date().toLocaleTimeString('en-GB', { timeZone: env.TZ }).slice(0, 5);
      if (hhmm === '06:00') return;
      await retryPendingDispatchJob(env, store, dispatcher).catch((err) =>
        console.error('❌ [Retry] Falha:', err)
      );
    }
  );

  const shutdown = (signal: string) => {
    console.log(`\n🛑 Recebido ${signal}. Encerrando agendamentos e servidor HTTP...`);
    syncJob.stop();
    dispatchJob.stop();
    retryJob.stop();
    if (httpServer) {
      httpServer.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 5000).unref();
    } else {
      process.exit(0);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
