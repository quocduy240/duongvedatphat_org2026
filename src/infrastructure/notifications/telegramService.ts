import type { TelegramPort } from '../../domain/repositories';

export interface TelegramConfig {
  botToken?: string;
  chatId?: string;
}

export class WorkersTelegramAdapter implements TelegramPort {
  private readonly botToken: string;
  private readonly chatId: string;

  constructor(config: TelegramConfig) {
    this.botToken = (config.botToken ?? '').trim();
    this.chatId = (config.chatId ?? '').trim();
  }

  async sendOpsAlert(message: string): Promise<{ sent: boolean; error?: string }> {
    if (!this.botToken || !this.chatId) {
      return {
        sent: false,
        error: 'TELEGRAM_BOT_TOKEN hoặc TELEGRAM_CHAT_ID chưa được cấu hình.',
      };
    }

    const endpoint = `https://api.telegram.org/bot${encodeURIComponent(this.botToken)}/sendMessage`;
    const safeText = message.slice(0, 3900);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: this.chatId,
          text: safeText,
          disable_web_page_preview: true,
        }),
      });

      if (!response.ok) {
        const bodyText = await response.text().catch(() => '');
        return {
          sent: false,
          error: `Telegram API HTTP ${response.status}: ${bodyText.slice(0, 200)}`,
        };
      }

      return { sent: true };
    } catch (err) {
      return {
        sent: false,
        error: err instanceof Error ? err.message : 'Lỗi kết nối Telegram API.',
      };
    }
  }
}
