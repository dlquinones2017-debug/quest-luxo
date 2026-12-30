import { brands } from "../../data/brands.ts";
import type { LeadCapturePayloadInput } from "./leadCapture.ts";
import { normalizeWatchRequestType } from "./watchRequestType.ts";

export const sourceLookValues = [
  "dress",
  "sport",
  "diver",
  "chronograph",
  "gmt",
  "statement",
  "known-model",
] as const;

export type SourceLook = (typeof sourceLookValues)[number];

export const sourceBudgetValues = [
  "under-10k",
  "10-20k",
  "20-40k",
  "40-75k",
  "75k-plus",
] as const;

export type SourceBudget = (typeof sourceBudgetValues)[number];

export const sourceOccasionValues = [
  "gift",
  "wedding",
  "milestone",
  "personal",
  "other",
] as const;

export type SourceOccasion = (typeof sourceOccasionValues)[number];

export const sourceConditionValues = ["new", "pre-owned", "either"] as const;

export type SourceCondition = (typeof sourceConditionValues)[number];

export const sourceLookLabels: Readonly<Record<SourceLook, string>> = {
  dress: "a dress watch",
  sport: "a sport or everyday watch",
  diver: "a diver",
  chronograph: "a chronograph",
  gmt: "a GMT or travel watch",
  statement: "a statement or gold watch",
  "known-model": "a specific model",
};

export const sourceBudgetLabels: Readonly<Record<SourceBudget, string>> = {
  "under-10k": "Under $10,000",
  "10-20k": "$10–20k",
  "20-40k": "$20–40k",
  "40-75k": "$40–75k",
  "75k-plus": "$75k+",
};

export const sourceOccasionLabels: Readonly<Record<SourceOccasion, string>> = {
  gift: "a gift",
  wedding: "a wedding",
  milestone: "a milestone",
  personal: "personal wear",
  other: "another occasion",
};

export const sourceConditionLabels: Readonly<Record<SourceCondition, string>> = {
  new: "new",
  "pre-owned": "pre-owned",
  either: "new or pre-owned",
};

const brandNames = new Set(brands.map((brand) => brand.name));

export interface SourceRequestAnswers {
  readonly look: SourceLook | null;
  readonly knownModel: string | null;
  readonly brands: readonly string[];
  readonly openToSuggestions: boolean;
  readonly budget: SourceBudget | null;
  readonly budgetFlexible: boolean;
  readonly neededBy: string | null;
  readonly occasion: SourceOccasion | null;
  readonly wristSize: string | null;
  readonly condition: SourceCondition | null;
  readonly notes: string | null;
}

export interface SourceRequestInput {
  readonly requestType?: string | null;
  readonly sourceLook?: string | null;
  readonly sourceKnownModel?: string | null;
  readonly sourceBrands?: string | readonly string[] | null;
  readonly sourceOpenToSuggestions?: string | boolean | null;
  readonly sourceBudget?: string | null;
  readonly sourceBudgetFlexible?: string | boolean | null;
  readonly sourceNeededBy?: string | null;
  readonly sourceOccasion?: string | null;
  readonly sourceWristSize?: string | null;
  readonly sourceCondition?: string | null;
  readonly sourceNotes?: string | null;
}

const clean = (value?: string | null, limit = 240): string | null => {
  const normalized = value?.replace(/\s+/g, " ").trim().slice(0, limit);
  return normalized ? normalized : null;
};

const truthy = (value?: string | boolean | null): boolean =>
  value === true || value === "true" || value === "on" || value === "1" || value === "yes";

const asList = (value?: string | readonly string[] | null): string[] => {
  if (Array.isArray(value)) return value.flatMap((item) => asList(item));
  if (typeof value !== "string") return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const isLook = (value: string | null): value is SourceLook =>
  Boolean(value && (sourceLookValues as readonly string[]).includes(value));

const isBudget = (value: string | null): value is SourceBudget =>
  Boolean(value && (sourceBudgetValues as readonly string[]).includes(value));

const isOccasion = (value: string | null): value is SourceOccasion =>
  Boolean(value && (sourceOccasionValues as readonly string[]).includes(value));

const isCondition = (value: string | null): value is SourceCondition =>
  Boolean(value && (sourceConditionValues as readonly string[]).includes(value));

const isoDate = (value?: string | null): string | null => {
  const cleaned = clean(value, 10);
  if (!cleaned || !/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) return null;
  const date = new Date(`${cleaned}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== cleaned) {
    return null;
  }
  return cleaned;
};

export function formatNeededByDate(value: string): string {
  const date = new Date(`${value}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function hasSourceRequestAnswers(input: SourceRequestInput = {}): boolean {
  return Boolean(
    clean(input.sourceLook, 40) ||
      clean(input.sourceKnownModel) ||
      asList(input.sourceBrands).length ||
      truthy(input.sourceOpenToSuggestions) ||
      clean(input.sourceBudget, 40) ||
      truthy(input.sourceBudgetFlexible) ||
      clean(input.sourceNeededBy, 10) ||
      clean(input.sourceOccasion, 40) ||
      clean(input.sourceWristSize, 40) ||
      clean(input.sourceCondition, 40) ||
      clean(input.sourceNotes, 2_000)
  );
}

export function normalizeSourceRequestAnswers(
  input: SourceRequestInput = {}
): SourceRequestAnswers {
  const lookValue = clean(input.sourceLook, 40)?.toLowerCase() ?? null;
  const budgetValue = clean(input.sourceBudget, 40)?.toLowerCase() ?? null;
  const occasionValue = clean(input.sourceOccasion, 40)?.toLowerCase() ?? null;
  const conditionValue = clean(input.sourceCondition, 40)?.toLowerCase() ?? null;
  const selectedBrands = [...new Set(asList(input.sourceBrands))]
    .filter((name) => brandNames.has(name))
    .slice(0, 12);

  return Object.freeze({
    look: isLook(lookValue) ? lookValue : null,
    knownModel: clean(input.sourceKnownModel),
    brands: Object.freeze(selectedBrands),
    openToSuggestions: truthy(input.sourceOpenToSuggestions),
    budget: isBudget(budgetValue) ? budgetValue : null,
    budgetFlexible: truthy(input.sourceBudgetFlexible),
    neededBy: isoDate(input.sourceNeededBy),
    occasion: isOccasion(occasionValue) ? occasionValue : null,
    wristSize: clean(input.sourceWristSize, 40),
    condition: isCondition(conditionValue) ? conditionValue : null,
    notes: clean(input.sourceNotes, 2_000),
  });
}

const joinList = (items: readonly string[]): string => {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} or ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, or ${items[items.length - 1]}`;
};

export function buildStructuredSourceRequest(
  answers: SourceRequestAnswers
): string | null {
  const parts: string[] = [];

  if (answers.look === "known-model" && answers.knownModel) {
    parts.push(answers.knownModel);
  } else if (answers.look && answers.look !== "known-model") {
    parts.push(sourceLookLabels[answers.look]);
  } else if (answers.knownModel) {
    parts.push(answers.knownModel);
  }

  if (answers.brands.length > 0) {
    parts.push(joinList(answers.brands));
  } else if (answers.openToSuggestions) {
    parts.push("open to suggestions");
  }

  if (answers.budget) {
    parts.push(
      answers.budgetFlexible
        ? `${sourceBudgetLabels[answers.budget]}, flexible`
        : sourceBudgetLabels[answers.budget]
    );
  } else if (answers.budgetFlexible) {
    parts.push("flexible budget");
  }

  if (answers.neededBy && answers.occasion) {
    parts.push(
      `needed by ${formatNeededByDate(answers.neededBy)} for ${sourceOccasionLabels[answers.occasion]}`
    );
  } else if (answers.neededBy) {
    parts.push(`needed by ${formatNeededByDate(answers.neededBy)}`);
  } else if (answers.occasion) {
    parts.push(`for ${sourceOccasionLabels[answers.occasion]}`);
  }

  if (answers.condition) {
    parts.push(sourceConditionLabels[answers.condition]);
  }

  if (answers.wristSize) {
    parts.push(`wrist ${answers.wristSize}`);
  }

  if (parts.length === 0 && !answers.notes) return null;

  const summary = parts.length > 0 ? `Your request: ${parts.join(", ")}` : "Your request:";
  return answers.notes ? `${summary}. Notes: ${answers.notes}` : summary;
}

export function sourceRequestBudgetLabel(answers: SourceRequestAnswers): string | null {
  if (answers.budget && answers.budgetFlexible) {
    return `${sourceBudgetLabels[answers.budget]}, flexible`;
  }
  if (answers.budget) return sourceBudgetLabels[answers.budget];
  if (answers.budgetFlexible) return "Flexible";
  return null;
}

export function sourceRequestTimelineLabel(answers: SourceRequestAnswers): string | null {
  if (answers.neededBy && answers.occasion) {
    return `Needed by ${formatNeededByDate(answers.neededBy)}; ${sourceOccasionLabels[answers.occasion]}`;
  }
  if (answers.neededBy) return `Needed by ${formatNeededByDate(answers.neededBy)}`;
  if (answers.occasion) return sourceOccasionLabels[answers.occasion];
  return null;
}

export function sourceRequestDesiredWatch(
  answers: SourceRequestAnswers,
  fallback?: string | null
): string | null {
  if (answers.knownModel) return answers.knownModel;
  if (answers.look && answers.look !== "known-model") {
    const brandsLabel = answers.brands.length > 0 ? ` · ${joinList(answers.brands)}` : "";
    return `${sourceLookLabels[answers.look]}${brandsLabel}`;
  }
  return clean(fallback);
}

const readBodyField = (body: Record<string, unknown>, key: string): string | null => {
  const value = body[key];
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "true" : "false";
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string").join(",");
  }
  return null;
};

export function readSourceRequestInput(body: unknown): SourceRequestInput {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return {};
  const record = body as Record<string, unknown>;
  return {
    requestType: readBodyField(record, "requestType"),
    sourceLook: readBodyField(record, "sourceLook"),
    sourceKnownModel: readBodyField(record, "sourceKnownModel"),
    sourceBrands: readBodyField(record, "sourceBrands"),
    sourceOpenToSuggestions: readBodyField(record, "sourceOpenToSuggestions"),
    sourceBudget: readBodyField(record, "sourceBudget"),
    sourceBudgetFlexible: readBodyField(record, "sourceBudgetFlexible"),
    sourceNeededBy: readBodyField(record, "sourceNeededBy"),
    sourceOccasion: readBodyField(record, "sourceOccasion"),
    sourceWristSize: readBodyField(record, "sourceWristSize"),
    sourceCondition: readBodyField(record, "sourceCondition"),
    sourceNotes: readBodyField(record, "sourceNotes"),
  };
}

/** Rebuild the structured request on the server. Client-supplied summary text is ignored. */
export function composeSourceLeadInput(
  body: unknown,
  base: LeadCapturePayloadInput
): LeadCapturePayloadInput & { structuredRequest?: string | null } {
  const sourceInput = readSourceRequestInput(body);
  const requestType = normalizeWatchRequestType(base.requestType ?? sourceInput.requestType);

  if (requestType !== "source" || !hasSourceRequestAnswers(sourceInput)) {
    return base;
  }

  const answers = normalizeSourceRequestAnswers(sourceInput);
  const structuredRequest = buildStructuredSourceRequest(answers);
  const desiredWatch = sourceRequestDesiredWatch(answers, base.desiredWatch);
  const budget = sourceRequestBudgetLabel(answers) ?? base.budget ?? null;
  const timeline = sourceRequestTimelineLabel(answers) ?? base.timeline ?? null;
  const brand =
    answers.brands.length === 1 ? answers.brands[0] ?? base.brand ?? null : base.brand ?? null;
  const messageParts = [structuredRequest, answers.notes ? null : clean(base.message, 2_000)].filter(
    Boolean
  );

  return {
    ...base,
    requestType: "source",
    brand,
    desiredWatch,
    budget,
    timeline,
    message: messageParts.join("\n\n") || base.message || null,
    structuredRequest,
  };
}

export function shouldUseSourceStepper(options: {
  readonly type?: string | null;
  readonly intent?: string | null;
}): boolean {
  const requestType = normalizeWatchRequestType(options.type);
  if (requestType === "sell" || requestType === "trade" || requestType === "consign") {
    return false;
  }
  if (requestType === "source") return true;

  const intent = options.intent?.trim().toLowerCase();
  return intent === "request" || intent === "request-this-watch";
}
