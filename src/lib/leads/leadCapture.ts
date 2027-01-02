import {
  createLeadIntakeContext,
  type LeadIntakeContext,
  type LeadIntent,
} from "./leadIntakeContext.ts";
import {
  normalizeWatchRequestType,
  type WatchRequestType,
} from "./watchRequestType.ts";
import { isSmsUpdatesSource } from "./smsConsent.ts";

export interface LeadCapturePayload {
  readonly name: string | null;
  readonly email: string | null;
  readonly phone: string | null;
  readonly intent: LeadIntent | null;
  /** Present only when the inquiry chose source, sell, trade or consign. */
  readonly requestType?: WatchRequestType;
  readonly brand: string | null;
  readonly collection: string | null;
  readonly reference: string | null;
  readonly desiredWatch: string | null;
  readonly budget: string | null;
  readonly timeline: string | null;
  readonly message: string | null;
  /** Present when a guided source request was composed on the server. */
  readonly structuredRequest?: string;
  readonly source: string;
  readonly createdAt: string;
  /** Present when the website recorded an SMS consent decision. */
  readonly sms_consent?: boolean;
  readonly consent_text?: string;
  readonly consent_timestamp?: string;
  readonly page_url?: string | null;
}

export interface LeadCapturePayloadInput {
  readonly name?: string | null;
  readonly email?: string | null;
  readonly phone?: string | null;
  readonly intent?: LeadIntent | string | null;
  readonly requestType?: WatchRequestType | string | null;
  readonly brand?: string | null;
  readonly collection?: string | null;
  readonly reference?: string | null;
  readonly desiredWatch?: string | null;
  readonly budget?: string | null;
  readonly timeline?: string | null;
  readonly message?: string | null;
  readonly structuredRequest?: string | null;
  readonly source?: string | null;
  readonly createdAt?: string | null;
}

const normalizeText = (value?: string | null): string | null => {
  const normalized = value?.trim();

  return normalized ? normalized : null;
};

export function createLeadCapturePayload(
  input: LeadCapturePayloadInput = {}
): LeadCapturePayload {
  const leadContext: LeadIntakeContext = createLeadIntakeContext({
    intent: input.intent,
    brand: input.brand,
    collection: input.collection,
    reference: input.reference,
  });
  const requestType = normalizeWatchRequestType(input.requestType);
  const structuredRequest = normalizeText(input.structuredRequest);

  return Object.freeze({
    name: normalizeText(input.name),
    email: normalizeText(input.email),
    phone: normalizeText(input.phone),
    intent: leadContext.intent ?? null,
    ...(requestType ? { requestType } : {}),
    brand: leadContext.brand ?? null,
    collection: leadContext.collection ?? null,
    reference: leadContext.reference ?? null,
    desiredWatch: normalizeText(input.desiredWatch),
    budget: normalizeText(input.budget),
    timeline: normalizeText(input.timeline),
    message: normalizeText(input.message),
    ...(structuredRequest ? { structuredRequest } : {}),
    source: normalizeText(input.source) ?? "begin-your-quest",
    createdAt: normalizeText(input.createdAt) ?? new Date().toISOString(),
  });
}

export function hasRequiredLeadContactFields(
  input: LeadCapturePayloadInput | LeadCapturePayload
): boolean {
  const payload = createLeadCapturePayload(input);

  if (isSmsUpdatesSource(payload.source)) {
    return Boolean(payload.name && payload.phone);
  }

  return Boolean(
    payload.name &&
      payload.email &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)
  );
}
