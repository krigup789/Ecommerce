/**
 * Modular Payment Provider Interface.
 *
 * PAYMENT GATEWAY STATUS: STRICTLY PENDING
 * No live payment gateway SDKs (Razorpay, Stripe, Cashfree, PayU, PhonePe)
 * are installed or integrated. All orders remain PENDING until an authorized
 * admin manually verifies payment or a provider is explicitly selected later.
 */

export type PaymentStatusType = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface PaymentInitRequest {
  orderId: string;
  orderNumber: string;
  amountPaise: bigint;
  customerEmail: string;
}

export interface PaymentInitResult {
  provider: string;
  status: PaymentStatusType;
  message: string;
  onlinePaymentAvailable: boolean;
}

export interface PaymentProvider {
  readonly id: string;
  readonly isConfigured: boolean;
  initiatePayment(req: PaymentInitRequest): Promise<PaymentInitResult>;
}

export class PendingManualProvider implements PaymentProvider {
  readonly id = "PENDING_MANUAL";
  readonly isConfigured = false;

  async initiatePayment(): Promise<PaymentInitResult> {
    return {
      provider: this.id,
      status: "PENDING",
      onlinePaymentAvailable: false,
      message:
        "Your order request has been received. Online payment is currently unavailable. Our team will contact you regarding your order.",
    };
  }
}

export function getActivePaymentProvider(): PaymentProvider {
  return new PendingManualProvider();
}
