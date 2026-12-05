export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type OrderPaymentMethod = "COD" | "SAFEPAY" | "ONLINE_TRANSFER";

export type OrderPaymentStatus =
  | "cod_due"
  | "awaiting_payment"
  | "paid"
  | "pending_verification"
  | "failed";

export interface OrderCustomer {
  fullName: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
}

export interface OrderLineItem {
  colorwayId: string;
  title: string;
  colorName: string;
  size: string;
  quantity: number;
  unitPricePkr: number;
  lineTotalPkr: number;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  status: OrderStatus;
  customer: OrderCustomer;
  items: OrderLineItem[];
  subtotalPkr: number;
  codFeePkr: number;
  totalPkr: number;
  paymentMethod: OrderPaymentMethod;
  paymentStatus: OrderPaymentStatus;
  transactionRef?: string;
  hasPaymentProof?: boolean;
  safepayTracker?: string;
  ntfySent?: boolean;
}
