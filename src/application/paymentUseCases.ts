import type {
  BookingEntity,
  PaymentWebhookEventEntity,
  PaymentWebhookProcessStatus,
  VietQrConfig,
  VietQrResult,
} from '../domain/entities';
import type {
  BookingRepository,
  CachePort,
  PaymentWebhookRepository,
  TelegramPort,
  TourRepository,
} from '../domain/repositories';
import {
  buildEmvCoVietQrPayload,
  buildVietQrImageUrl,
  calculateBookingFinancials,
  extractBookingCodeFromTransferContent,
  isBankConfigReady,
  normalizeVietnamesePhone,
} from '../domain/rules';
import {
  verifyPaymentWebhookRequest,
  type WebhookAuthHeaders,
} from '../infrastructure/crypto/webhookSignature';
import { DomainError } from './publicUseCases';

const PUBLIC_TOUR_CACHE_KEY = 'public:tour:bundle:v1';

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')} VNĐ`;
}

export class GenerateVietQrUseCase {
  constructor(
    private readonly tourRepo: TourRepository,
    private readonly bookingRepo: BookingRepository,
    private readonly bankConfig: VietQrConfig
  ) {}

  private async buildQrForBooking(
    booking: BookingEntity,
    requestedPhase?: 'auto' | 1 | 2
  ): Promise<VietQrResult> {
    const tour = await this.tourRepo.getPrimaryTour();
    const pricePerPerson = tour?.price_vnd ?? 25_000_000;
    const phase1PerPerson = tour?.deposit_phase1_vnd ?? 15_000_000;
    const phase2PerPerson = tour?.deposit_phase2_vnd ?? 10_000_000;

    const financials = calculateBookingFinancials({
      pilgrimCount: booking.pilgrim_count,
      pricePerPersonVnd: pricePerPerson,
      depositPhase1PerPersonVnd: phase1PerPerson,
      depositPhase2PerPersonVnd: phase2PerPerson,
      paidAmountVnd: booking.paid_amount_vnd,
    });

    let phase: 1 | 2;
    if (requestedPhase === 1) {
      phase = 1;
    } else if (requestedPhase === 2) {
      phase = 2;
    } else {
      phase = financials.paidAmountVnd < financials.phase1RequiredVnd ? 1 : 2;
    }

    let amountVnd = 0;
    if (phase === 1) {
      const remainingPhase1 = Math.max(0, financials.phase1RequiredVnd - financials.paidAmountVnd);
      amountVnd = remainingPhase1 > 0 ? remainingPhase1 : financials.remainingAmountVnd;
    } else {
      amountVnd = financials.remainingAmountVnd;
    }

    const addInfo = `${booking.booking_code} D${phase}`;
    const bankCode = this.bankConfig.bankCode.trim();
    const accountNo = this.bankConfig.accountNo.trim();
    const accountName = this.bankConfig.accountName.trim();
    const configured = isBankConfigReady(bankCode, accountNo);

    const qrImageUrl = configured
      ? buildVietQrImageUrl({
          bankCode,
          accountNo,
          accountName,
          amountVnd,
          addInfo,
        })
      : '';

    const emvQrPayload = configured
      ? buildEmvCoVietQrPayload({
          bankBin: bankCode,
          accountNo,
          amountVnd,
          addInfo,
        })
      : '';

    return {
      bookingCode: booking.booking_code,
      phase,
      amountVnd,
      addInfo,
      bankCode,
      accountNo,
      accountName,
      qrImageUrl,
      emvQrPayload,
      isBankConfigured: configured,
    };
  }

  async generateForPublicBooking(params: {
    bookingCode: string;
    phone: string;
    phase?: 'auto' | 1 | 2;
  }): Promise<VietQrResult> {
    const cleanCode = params.bookingCode.trim().toUpperCase();
    const normalizedPhone = normalizeVietnamesePhone(params.phone);
    if (!/^DP26-[A-Z0-9]{4}$/.test(cleanCode) || !normalizedPhone) {
      throw new DomainError('Vui lòng nhập đúng mã giữ chỗ (DP26-XXXX) và số điện thoại.', 400);
    }

    const details = await this.bookingRepo.findBookingByCodeAndPhone(cleanCode, normalizedPhone);
    if (!details) {
      throw new DomainError('Không tìm thấy phiếu đăng ký khớp với mã giữ chỗ và số điện thoại.', 404);
    }
    if (details.booking.booking_status === 'cancelled') {
      throw new DomainError('Phiếu đăng ký này đã bị hủy, không thể tạo mã VietQR.', 400);
    }

    return this.buildQrForBooking(details.booking, params.phase);
  }

  async generateForAdminBooking(params: {
    bookingId: string;
    phase?: 'auto' | 1 | 2;
  }): Promise<VietQrResult> {
    const details = await this.bookingRepo.findBookingById(params.bookingId);
    if (!details) {
      throw new DomainError('Không tìm thấy phiếu đăng ký.', 404);
    }
    return this.buildQrForBooking(details.booking, params.phase);
  }
}

interface NormalizedBankTransaction {
  provider: string;
  externalTxId: string;
  amountVnd: number;
  content: string;
  paidAtIso: string;
  transferDirection: 'in' | 'out';
  rawObject: Record<string, unknown>;
}

function normalizeInboundTransactions(parsed: unknown): NormalizedBankTransaction[] {
  if (!parsed || typeof parsed !== 'object') return [];
  const root = parsed as Record<string, unknown>;

  // Casso sends { error: 0, data: [ { id, tid, amount, description, when } ] }
  const items: unknown[] = Array.isArray(root.data) ? root.data : [root];
  const providerFallback =
    typeof root.provider === 'string' && root.provider.trim()
      ? root.provider.trim()
      : Array.isArray(root.data)
        ? 'casso'
        : typeof root.gateway === 'string' && root.gateway.trim()
          ? 'sepay'
          : 'bank_webhook';

  const normalized: NormalizedBankTransaction[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;

    const rawId =
      obj.external_tx_id ??
      obj.referenceCode ??
      obj.tid ??
      obj.transactionId ??
      obj.tx_id ??
      obj.id;
    const externalTxId = rawId !== undefined && rawId !== null ? String(rawId).trim() : '';
    if (!externalTxId) continue;

    const rawAmount = obj.transferAmount ?? obj.amount_vnd ?? obj.amount ?? 0;
    const amountVnd = Number(rawAmount);
    const rawContent =
      obj.content ?? obj.description ?? obj.transferContent ?? obj.memo ?? obj.addInfo ?? '';
    const content = String(rawContent ?? '').trim();

    const transferType = String(obj.transferType ?? 'in').toLowerCase();
    const transferDirection: 'in' | 'out' =
      transferType === 'out' || amountVnd < 0 ? 'out' : 'in';

    const rawWhen = obj.transactionDate ?? obj.when ?? obj.paid_at ?? obj.createdAt;
    let paidAtIso = new Date().toISOString();
    if (typeof rawWhen === 'string' && rawWhen.trim()) {
      const parsedDate = new Date(rawWhen.trim().replace(' ', 'T'));
      if (!Number.isNaN(parsedDate.getTime())) {
        paidAtIso = parsedDate.toISOString();
      }
    }

    const provider =
      typeof obj.provider === 'string' && obj.provider.trim()
        ? obj.provider.trim()
        : typeof obj.gateway === 'string' && obj.gateway.trim()
          ? `sepay:${obj.gateway.trim()}`
          : providerFallback;

    normalized.push({
      provider: provider.slice(0, 48),
      externalTxId: externalTxId.slice(0, 128),
      amountVnd: Number.isFinite(amountVnd) ? Math.round(amountVnd) : 0,
      content: content.slice(0, 500),
      paidAtIso,
      transferDirection,
      rawObject: obj,
    });
  }

  return normalized;
}

export interface WebhookTransactionOutcome {
  external_tx_id: string;
  booking_code: string | null;
  amount_vnd: number;
  status: PaymentWebhookProcessStatus;
  idempotent: boolean;
  payment_id?: string;
}

export class HandlePaymentWebhookUseCase {
  constructor(
    private readonly webhookRepo: PaymentWebhookRepository,
    private readonly tourRepo: TourRepository,
    private readonly bookingRepo: BookingRepository,
    private readonly cache: CachePort,
    private readonly telegram: TelegramPort,
    private readonly webhookSecret: string | undefined
  ) {}

  async handleInboundWebhook(params: {
    rawBody: string;
    headers: WebhookAuthHeaders;
  }): Promise<{ processed: number; outcomes: WebhookTransactionOutcome[] }> {
    const isAuthenticated = await verifyPaymentWebhookRequest({
      rawBody: params.rawBody,
      secret: this.webhookSecret,
      headers: params.headers,
    });

    if (!isAuthenticated) {
      throw new DomainError('Xác thực chữ ký/mã bí mật webhook thanh toán không hợp lệ.', 401);
    }

    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(params.rawBody);
    } catch {
      throw new DomainError('Payload webhook không phải JSON hợp lệ.', 400);
    }

    const transactions = normalizeInboundTransactions(parsedBody);
    if (transactions.length === 0) {
      throw new DomainError('Không tìm thấy giao dịch hợp lệ trong payload webhook.', 400);
    }

    const tour = await this.tourRepo.getPrimaryTour();
    const pricePerPerson = tour?.price_vnd ?? 25_000_000;
    const phase1PerPerson = tour?.deposit_phase1_vnd ?? 15_000_000;
    const phase2PerPerson = tour?.deposit_phase2_vnd ?? 10_000_000;

    const outcomes: WebhookTransactionOutcome[] = [];

    for (const tx of transactions) {
      const bookingCode = extractBookingCodeFromTransferContent(tx.content);

      const insertedRes = await this.webhookRepo.insertIdempotentEvent({
        provider: tx.provider,
        external_tx_id: tx.externalTxId,
        booking_code: bookingCode,
        amount_vnd: Math.max(0, tx.amountVnd),
        raw_payload_json: JSON.stringify(tx.rawObject),
        process_status: 'received',
      });

      if (!insertedRes.inserted) {
        outcomes.push({
          external_tx_id: tx.externalTxId,
          booking_code: insertedRes.event.booking_code,
          amount_vnd: insertedRes.event.amount_vnd,
          status: 'ignored_duplicate',
          idempotent: true,
        });
        continue;
      }

      const eventId = insertedRes.event.id;

      // Reject outgoing transfers or non-positive/unreasonable amounts
      if (tx.transferDirection === 'out' || tx.amountVnd <= 0 || tx.amountVnd > 10_000_000_000) {
        await this.webhookRepo.updateEventProcessStatus(eventId, 'invalid_amount', bookingCode);
        outcomes.push({
          external_tx_id: tx.externalTxId,
          booking_code: bookingCode,
          amount_vnd: tx.amountVnd,
          status: 'invalid_amount',
          idempotent: false,
        });
        continue;
      }

      if (!bookingCode) {
        await this.webhookRepo.updateEventProcessStatus(eventId, 'manual_review', null);
        await this.telegram.sendOpsAlert(
          `[ĐỐI SOÁT THỦ CÔNG] Nhận chuyển khoản ${formatVnd(tx.amountVnd)} (Mã GD: ${tx.externalTxId}) nhưng không tìm thấy mã giữ chỗ DP26-XXXX trong nội dung: "${tx.content.slice(0, 120)}". Vui lòng kiểm tra mục Đối soát trong /admin.`
        );
        outcomes.push({
          external_tx_id: tx.externalTxId,
          booking_code: null,
          amount_vnd: tx.amountVnd,
          status: 'manual_review',
          idempotent: false,
        });
        continue;
      }

      const booking = await this.bookingRepo.findBookingByCode(bookingCode);
      if (!booking || booking.booking_status === 'cancelled') {
        await this.webhookRepo.updateEventProcessStatus(eventId, 'manual_review', bookingCode);
        await this.telegram.sendOpsAlert(
          `[ĐỐI SOÁT THỦ CÔNG] Nhận chuyển khoản ${formatVnd(tx.amountVnd)} cho mã ${bookingCode} (Mã GD: ${tx.externalTxId}), nhưng phiếu không tồn tại hoặc đã hủy. Vui lòng kiểm tra trong /admin.`
        );
        outcomes.push({
          external_tx_id: tx.externalTxId,
          booking_code: bookingCode,
          amount_vnd: tx.amountVnd,
          status: 'manual_review',
          idempotent: false,
        });
        continue;
      }

      const priorFinancials = calculateBookingFinancials({
        pilgrimCount: booking.pilgrim_count,
        pricePerPersonVnd: pricePerPerson,
        depositPhase1PerPersonVnd: phase1PerPerson,
        depositPhase2PerPersonVnd: phase2PerPerson,
        paidAmountVnd: booking.paid_amount_vnd,
      });

      const paidPhase = priorFinancials.paidAmountVnd < priorFinancials.phase1RequiredVnd ? 1 : 2;
      const nextPaidAmount = booking.paid_amount_vnd + tx.amountVnd;
      const nextFinancials = calculateBookingFinancials({
        pilgrimCount: booking.pilgrim_count,
        pricePerPersonVnd: pricePerPerson,
        depositPhase1PerPersonVnd: phase1PerPerson,
        depositPhase2PerPersonVnd: phase2PerPerson,
        paidAmountVnd: nextPaidAmount,
      });

      const payment = await this.bookingRepo.recordPaymentAndUpdateBooking({
        booking_id: booking.id,
        phase: paidPhase,
        amount_vnd: tx.amountVnd,
        method: 'bank_transfer',
        reference_note: `Auto Webhook (${tx.provider}) #${tx.externalTxId}: ${tx.content.slice(0, 140)}`,
        recorded_by_admin_id: null,
        paid_at: tx.paidAtIso,
        next_paid_amount_vnd: nextPaidAmount,
        next_payment_status: nextFinancials.paymentStatus,
      });

      await this.webhookRepo.updateEventProcessStatus(eventId, 'matched', bookingCode);
      await this.cache.delete(PUBLIC_TOUR_CACHE_KEY);

      const statusLabel =
        nextFinancials.paymentStatus === 'paid' ? 'HOÀN TẤT 100%' : 'ĐÃ CỌC MỘT PHẦN';
      await this.telegram.sendOpsAlert(
        `[THU TIỀN TỰ ĐỘNG] Mã ${booking.booking_code} — ${booking.contact_name} (${booking.pilgrim_count} khách)\n` +
          `• Vừa nhận: ${formatVnd(tx.amountVnd)} (Đợt ${paidPhase})\n` +
          `• Đã đóng lũy kế: ${formatVnd(nextPaidAmount)} / ${formatVnd(nextFinancials.totalAmountVnd)}\n` +
          `• Trạng thái: ${statusLabel}\n` +
          `• Mã GD ngân hàng: ${tx.externalTxId}`
      );

      outcomes.push({
        external_tx_id: tx.externalTxId,
        booking_code: booking.booking_code,
        amount_vnd: tx.amountVnd,
        status: 'matched',
        idempotent: false,
        payment_id: payment.id,
      });
    }

    return {
      processed: outcomes.length,
      outcomes,
    };
  }

  async listRecentWebhookEvents(limit = 50): Promise<PaymentWebhookEventEntity[]> {
    return this.webhookRepo.listRecentEvents(limit);
  }
}
