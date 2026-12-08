import type { EnvConfig } from '../config/env.js';

export class EvolutionDispatcher {
  constructor(private readonly env: EnvConfig) {}

  private assertConfigured(): { baseUrl: string; apiKey: string; instance: string } {
    if (!this.env.EVOLUTION_API_URL || !this.env.EVOLUTION_API_KEY || !this.env.EVOLUTION_INSTANCE) {
      throw new Error(
        'Evolution API credentials missing (EVOLUTION_API_URL, EVOLUTION_API_KEY, EVOLUTION_INSTANCE).'
      );
    }
    return {
      baseUrl: this.env.EVOLUTION_API_URL.replace(/\/$/, ''),
      apiKey: this.env.EVOLUTION_API_KEY,
      instance: this.env.EVOLUTION_INSTANCE,
    };
  }

  async sendText(remoteJid: string, text: string): Promise<void> {
    if (this.env.DRY_RUN) {
      console.log(`[DRY_RUN] sendText -> ${remoteJid}\n${text}\n`);
      return;
    }

    const { baseUrl, apiKey, instance } = this.assertConfigured();
    const url = `${baseUrl}/message/sendText/${encodeURIComponent(instance)}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKey,
      },
      body: JSON.stringify({
        number: remoteJid,
        text,
      }),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Evolution sendText failed (${response.status}): ${body}`);
    }
  }

  /** Sent as a document so WhatsApp does not recompress the PNG. */
  async sendImageAsDocument(remoteJid: string, imageBuffer: Buffer, caption: string): Promise<void> {
    if (this.env.DRY_RUN) {
      console.log(
        `[DRY_RUN] sendImageAsDocument -> ${remoteJid} (${imageBuffer.byteLength} bytes)\nCaption: ${caption}\n`
      );
      return;
    }

    const { baseUrl, apiKey, instance } = this.assertConfigured();
    const url = `${baseUrl}/message/sendMedia/${encodeURIComponent(instance)}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKey,
      },
      body: JSON.stringify({
        number: remoteJid,
        mediatype: 'document',
        mimetype: 'image/png',
        media: imageBuffer.toString('base64'),
        caption,
        fileName: 'cardapio-semanal-ru-ufc.png',
      }),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Evolution sendMedia failed (${response.status}): ${body}`);
    }
  }

  async sendAdminAlert(message: string): Promise<void> {
    const adminJid = this.env.ADMIN_WHATSAPP_JID;
    if (!adminJid) {
      console.warn('⚠️ ADMIN_WHATSAPP_JID not set; skipping admin alert:', message);
      return;
    }
    await this.sendText(adminJid, `🚨 *[RU UFC Bot - Alerta]*\n${message}`);
  }
}
