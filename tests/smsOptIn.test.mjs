import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createLeadCapturePayload, hasRequiredLeadContactFields } from "../src/lib/leads/leadCapture.ts";
import {
  createSmsConsentRecord,
  resolveSmsConsent,
  SMS_CONSENT_LABEL,
  SMS_UPDATES_SOURCE,
} from "../src/lib/leads/smsConsent.ts";
import { createLuxuryWorkforceEvent } from "../src/lib/command/luxuryWorkforceEvent.ts";
import { randomBytes } from "node:crypto";

const readRepositoryFile = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

const checkboxMarkup = (source) => {
  const match = source.match(/<input\b[^>]*name="smsConsent"[^>]*>/);
  assert.ok(match, "SMS consent checkbox must be present");
  return match[0];
};

test("SMS consent label is the exact approved disclosure", () => {
  assert.equal(
    SMS_CONSENT_LABEL,
    "I agree to receive text messages from Quest Luxo (QueLux Enterprises LLC) at the phone number provided, including replies to my inquiry, appointment and consultation scheduling, and updates about my request. Message frequency varies. Msg & data rates may apply. Reply HELP for help or STOP to opt out. Consent is not a condition of purchase or of submitting an inquiry. See our Privacy Policy and Terms of Use."
  );
});

test("sms-updates page is public, indexable, and keeps the consent box unchecked and optional", async () => {
  const page = await readRepositoryFile("src/pages/sms-updates.astro");
  const checkbox = await readRepositoryFile("src/components/SmsConsentCheckbox.astro");

  assert.match(page, /canonicalPath="\/sms-updates\/"/);
  assert.match(page, /robots="index,follow"/);
  assert.match(page, /Get text updates from Quest Luxo/);
  assert.match(
    page,
    /Opt in to receive text messages from Quest Luxo about your inquiry, appointments and account updates\. Signing up is optional\./
  );
  assert.match(page, /First name/);
  assert.match(page, /Mobile phone number/);
  assert.match(page, /type="tel"/);
  assert.match(page, /Sign up for texts/);
  assert.match(page, /You must be 18 or older to sign up for texts\./);
  const submitIndex = page.indexOf('data-sms-submit');
  const eligibilityNoteIndex = page.indexOf("You must be 18 or older to sign up for texts.");
  const operatorNoteIndex = page.indexOf("Quest Luxo is operated by QueLux Enterprises LLC");
  assert.ok(submitIndex > 0 && eligibilityNoteIndex > submitIndex && operatorNoteIndex > eligibilityNoteIndex);
  assert.match(
    page,
    /Quest Luxo is operated by QueLux Enterprises LLC, Atlanta, Georgia\. Questions: info@questluxo\.com\./
  );
  assert.match(page, /<SmsConsentCheckbox/);
  assert.match(checkbox, /<label class="sms-consent"/);
  assert.match(checkbox, /href="\/privacy"/);
  assert.match(checkbox, /href="\/terms"/);
  const input = checkboxMarkup(checkbox);
  assert.doesNotMatch(input, /\bchecked\b/);
  assert.doesNotMatch(input, /\brequired\b/);
  assert.match(page, /source: SMS_UPDATES_SOURCE/);
  assert.match(page, /\/api\/leads\/submit/);
});

test("begin-your-quest keeps the SMS box unchecked, optional, and under the phone field", async () => {
  const page = await readRepositoryFile("src/pages/begin-your-quest.astro");
  const phoneIndex = page.indexOf('name="phone"');
  const checkboxIndex = page.indexOf("<SmsConsentCheckbox");
  const submitIndex = page.indexOf("Begin My Quest");

  assert.ok(phoneIndex > 0 && checkboxIndex > phoneIndex && submitIndex > checkboxIndex);
  assert.match(page, /createSmsConsentSubmission/);
  assert.match(page, /\.\.\.smsConsent/);
  const checkbox = await readRepositoryFile("src/components/SmsConsentCheckbox.astro");
  const input = checkboxMarkup(checkbox);
  assert.doesNotMatch(input, /\bchecked\b/);
  assert.doesNotMatch(input, /\brequired\b/);
});

test("footer, sitemap, privacy, and terms publish the SMS opt-in disclosures", async () => {
  const [footer, sitemap, privacy, terms, robots, updates] = await Promise.all([
    readRepositoryFile("src/components/Footer.astro"),
    readRepositoryFile("src/pages/sitemap.xml.ts"),
    readRepositoryFile("src/pages/privacy.astro"),
    readRepositoryFile("src/pages/terms.astro"),
    readRepositoryFile("public/robots.txt"),
    readRepositoryFile("src/markup/updates.html"),
  ]);

  assert.match(footer, /href="\/sms-updates\/">Text updates</);
  assert.match(updates, /href="\/sms-updates\/">Text updates</);
  assert.match(sitemap, /"\/sms-updates\/"/);
  assert.match(privacy, /Effective date:<\/strong> January 2, 2027/);
  assert.match(
    privacy,
    /Text messaging opt-in data and consent are never shared with third parties or affiliates for marketing or promotional purposes\./
  );
  const disclosureIndex = privacy.indexOf("Service providers and disclosure");
  const smsIndex = privacy.indexOf("Text messaging (SMS)");
  const crmIndex = privacy.indexOf("Inquiry follow-up and CRM");
  assert.ok(disclosureIndex > 0 && smsIndex > disclosureIndex && crmIndex > smsIndex);
  assert.match(
    privacy,
    /If you opt in to text messages from Quest Luxo, we use your mobile phone number and your consent record only to send the text messages you agreed to receive and to manage your preferences\. No mobile information will be shared with third parties or affiliates for marketing or promotional purposes\. Text messaging originator opt-in data and consent will not be shared with any third parties, except aggregators and providers of the text message services\. All the above categories exclude text messaging originator opt-in data and consent; this information will not be shared with any third parties, excluding aggregators and providers of the text message services\. You can opt out at any time by replying STOP\./
  );
  assert.match(terms, /Effective date:<\/strong> January 2, 2027/);
  const smsTermsIndex = terms.indexOf("SMS Terms: Quest Luxo Text Updates");
  const contactIndex = terms.indexOf("<h2>Contact</h2>");
  assert.ok(smsTermsIndex > 0 && contactIndex > smsTermsIndex);
  for (const line of [
    "Program name: Quest Luxo Text Updates.",
    "Program description: By opting in, you agree to receive text messages from Quest Luxo (QueLux Enterprises LLC) about your inquiry, appointment and consultation scheduling, and updates about your request.",
    "Eligibility: You must be 18 or older to opt in to Quest Luxo text messages.",
    "How to opt in: Check the optional, unchecked text message consent box on",
    "https://questluxo.com/sms-updates/",
    "https://questluxo.com/begin-your-quest/",
    "Consent is not a condition of purchase or of submitting an inquiry.",
    "Message frequency: Message frequency varies.",
    "Costs: Message and data rates may apply for messages sent to you from us and to us from you. For questions about your text or data plan, contact your wireless provider.",
    "Opt out: You can cancel at any time by replying STOP. After you send STOP, we will send one message confirming your opt-out, and you will receive no further text messages from us. To opt back in, reply START or sign up again as you did initially.",
    "Help: Reply HELP for help, or contact us at",
    "470-801-5421.",
    "Carrier liability: Carriers are not liable for delayed or undelivered messages.",
    "Privacy: For privacy questions, see our Privacy Policy at",
    "https://questluxo.com/privacy",
    "No mobile information or text messaging opt-in data will be shared with third parties or affiliates for marketing or promotional purposes.",
    "We comply with applicable carrier and industry standards and laws for text messaging.",
  ]) {
    assert.equal(terms.includes(line), true, line);
  }
  const programDescriptionIndex = terms.indexOf("Program description:");
  const eligibilityIndex = terms.indexOf("Eligibility: You must be 18 or older to opt in to Quest Luxo text messages.");
  const howToOptInIndex = terms.indexOf("How to opt in:");
  assert.ok(
    programDescriptionIndex > 0 &&
      eligibilityIndex > programDescriptionIndex &&
      howToOptInIndex > eligibilityIndex
  );
  assert.doesNotMatch(robots, /sms-updates/);
  assert.match(robots, /Allow: \//);
});

test("SMS consent is recorded only when the phone is filled and the box is checked", () => {
  assert.equal(resolveSmsConsent("4045550100", true), true);
  assert.equal(resolveSmsConsent("4045550100", false), false);
  assert.equal(resolveSmsConsent("", true), false);
  assert.equal(resolveSmsConsent(null, true), false);

  const optedIn = createSmsConsentRecord(
    {
      sms_consent: true,
      consent_timestamp: "2027-01-02T12:00:00.000Z",
      page_url: "https://questluxo.com/sms-updates/",
    },
    "4045550100"
  );
  assert.deepEqual(optedIn, {
    sms_consent: true,
    consent_text: SMS_CONSENT_LABEL,
    consent_timestamp: "2027-01-02T12:00:00.000Z",
    page_url: "https://questluxo.com/sms-updates/",
  });

  const unchecked = createSmsConsentRecord(
    { sms_consent: false, page_url: "https://questluxo.com/begin-your-quest/" },
    "4045550100"
  );
  assert.equal(unchecked.sms_consent, false);
  assert.equal(unchecked.consent_text, SMS_CONSENT_LABEL);

  const missingPhone = createSmsConsentRecord({ sms_consent: true }, "");
  assert.equal(missingPhone.sms_consent, false);
});

test("sms-updates submissions need a first name and phone, not an email", () => {
  const smsLead = createLeadCapturePayload({
    name: "Alex",
    phone: "4045550100",
    source: SMS_UPDATES_SOURCE,
  });
  assert.equal(hasRequiredLeadContactFields(smsLead), true);
  assert.equal(
    hasRequiredLeadContactFields({ name: "Alex", source: SMS_UPDATES_SOURCE }),
    false
  );
  assert.equal(
    hasRequiredLeadContactFields({
      name: "Alex Client",
      email: "alex@example.com",
      source: "begin-your-quest",
    }),
    true
  );
});

test("canonical inquiry events still accept recorded SMS consent fields", () => {
  const payload = {
    ...createLeadCapturePayload({
      name: "Alex Client",
      email: "alex@example.com",
      phone: "4045550100",
      source: "begin-your-quest",
    }),
    ...createSmsConsentRecord(
      {
        sms_consent: true,
        consent_timestamp: "2027-01-02T12:00:00.000Z",
        page_url: "https://questluxo.com/begin-your-quest/",
      },
      "4045550100"
    ),
  };
  const key = randomBytes(32);
  try {
    const event = createLuxuryWorkforceEvent(
      {
        id: "lead_sms-consent-unit",
        savedAt: "2027-01-02T12:00:00.000Z",
        payload,
      },
      key
    );
    assert.equal(event.payload.sms_consent, true);
    assert.equal(event.payload.consent_text, SMS_CONSENT_LABEL);
  } finally {
    key.fill(0);
  }
});
