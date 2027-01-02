/** Exact checkbox label recorded with every SMS consent decision. */
export const SMS_CONSENT_LABEL =
  "I agree to receive text messages from Quest Luxo (QueLux Enterprises LLC) at the phone number provided, including replies to my inquiry, appointment and consultation scheduling, and updates about my request. Message frequency varies. Msg & data rates may apply. Reply HELP for help or STOP to opt out. Consent is not a condition of purchase or of submitting an inquiry. See our Privacy Policy and Terms of Use.";

export const SMS_UPDATES_SOURCE = "sms-updates";

export interface SmsConsentRecord {
  readonly sms_consent: boolean;
  readonly consent_text: string;
  readonly consent_timestamp: string;
  readonly page_url: string | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function isSmsUpdatesSource(source?: string | null): boolean {
  return source?.trim() === SMS_UPDATES_SOURCE;
}

export function phoneIsFilled(phone?: string | null): boolean {
  return Boolean(phone?.trim());
}

export function readSmsConsentChecked(input: unknown): boolean {
  if (!isRecord(input)) return false;

  const value = input.sms_consent ?? input.smsConsent;
  return value === true || value === "true" || value === "on" || value === "1";
}

/** Consent is recorded only when the box is checked and a phone number is present. */
export function resolveSmsConsent(phone: string | null | undefined, checked: boolean): boolean {
  return checked && phoneIsFilled(phone);
}

export function normalizeConsentTimestamp(value: unknown): string {
  if (typeof value === "string" && Number.isFinite(Date.parse(value))) {
    return new Date(value).toISOString();
  }

  return new Date().toISOString();
}

export function normalizePageUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, 2_000) : null;
}

export function createSmsConsentRecord(
  input: unknown,
  phone: string | null | undefined
): SmsConsentRecord {
  const record = isRecord(input) ? input : {};

  return Object.freeze({
    sms_consent: resolveSmsConsent(phone, readSmsConsentChecked(record)),
    consent_text: SMS_CONSENT_LABEL,
    consent_timestamp: normalizeConsentTimestamp(record.consent_timestamp),
    page_url: normalizePageUrl(record.page_url ?? record.pageUrl),
  });
}

export function createSmsConsentSubmission(options: {
  readonly phone?: string | null;
  readonly checked: boolean;
  readonly pageUrl: string;
  readonly timestamp?: string;
}): SmsConsentRecord {
  return createSmsConsentRecord(
    {
      sms_consent: options.checked,
      consent_timestamp: options.timestamp ?? new Date().toISOString(),
      page_url: options.pageUrl,
    },
    options.phone
  );
}
