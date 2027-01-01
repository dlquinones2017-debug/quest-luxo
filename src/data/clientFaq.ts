import { PUBLIC_ENTITY_SUMMARY } from "./organizationProfile.ts";

/** Visible client FAQ. The home page, /faq, and FAQPage JSON-LD all read this list. */

export interface ClientFaqItem {
  readonly question: string;
  readonly answer: string;
}

export const clientFaqItems: readonly ClientFaqItem[] = [
  {
    question: "What is Quest Luxo?",
    answer: PUBLIC_ENTITY_SUMMARY,
  },
  {
    question: "How does direct sourcing work?",
    answer:
      "Quest Luxo operates as a private sourcing and brokerage advisory rather than a traditional inventory-led retailer. After you submit Begin Your Quest or otherwise express interest, we qualify the request and confirm the exact watch, reference, configuration, condition, completeness, budget, and agreed sourcing timeline. If you decide to proceed, we send a written sourcing agreement and invoice for the sourcing deposit. Once the signed agreement and deposit are received, the mandate becomes active and Quest Luxo searches its dealer and private-market network, evaluates suitable examples, verifies the opportunity, and presents a specific watch for your approval before the remaining balance is due.",
  },
  {
    question: "Is a deposit required to begin sourcing?",
    answer:
      "Yes. Our standard sourcing deposit is 10% of the quoted watch price. The deposit confirms the client's commitment, activates the sourcing mandate, and is credited in full toward the final invoice if the transaction closes. If Quest Luxo does not locate a qualifying watch within the agreed sourcing timeline, or the transaction cannot be completed because of a fault attributable to Quest Luxo, the deposit is returned. If the buyer cancels, changes their mind, becomes unavailable, or otherwise backs out for reasons not caused by Quest Luxo after the mandate has been activated, the buyer understands that the deposit is forfeited under the signed sourcing agreement. Any transaction-specific exception will be documented in writing.",
  },
  {
    question: "Is the displayed MSRP my purchase price?",
    answer:
      "No. MSRP is the manufacturer’s suggested retail price; Original MSRP identifies a historical manufacturer retail benchmark for the stated period. RRP is a recommended retail price explicitly published by an authorized retailer. Where verified, we show the source, currency, market, tax basis, and date checked. These figures are reference benchmarks. Your purchase price depends on the exact watch, configuration, condition, completeness, service history, seller, availability, and timing. Quest Luxo confirms the specific watch and transaction price in a sourcing quote.",
  },
  {
    question: "What identity and security verification may be required?",
    answer:
      "Quest Luxo uses risk-based vetting protocols to protect both the client and Quest Luxo against fraud, payment diversion, identity misuse, and shipment risk. Depending on the transaction, we may require a live video call, photographs of the front and back of a current government-issued driver's license or other acceptable identification, confirmation that the signer, payment account, and shipment recipient match, address verification, payment-instruction confirmation, and other reasonable security checks appropriate to the value or structure of the transaction. When identification images are requested, clients may redact nonessential sensitive information when instructed by Quest Luxo, provided enough information remains visible to complete the required verification.",
  },
  {
    question: "How does shipping work?",
    answer:
      "Domestic watch shipments are complimentary and fully insured. We typically use FedEx overnight to two-day service. For security, the shipment must be directed to a staffed FedEx location rather than an authorized third-party pickup location. The purchaser must pick up the package in person, provide a valid government-issued photo ID, and complete the required direct-signature process. Shipping instructions are confirmed before dispatch.",
  },
  {
    question: "What should I do when my watch arrives?",
    answer:
      "We strongly recommend recording the unboxing from the moment the sealed shipment is shown on camera. Film the exterior package, opening process, watch, accessories, box, papers, and any included contents. Before wearing the watch, inspect its condition, confirm it matches the description, and test the primary functions that can be safely checked. If anything appears inconsistent, contact Quest Luxo promptly and preserve the packaging and recording.",
  },
  {
    question: "How do payments work?",
    answer:
      "Transactions over $5,000 are paid by bank wire. Transactions under $5,000 may be paid by Zelle when approved for the transaction. Payment instructions are provided directly by Quest Luxo and should always be verified before funds are sent. Never send payment using instructions received from an unverified third party or an unexpected message.",
  },
  {
    question: "Do Georgia residents pay sales tax?",
    answer:
      "Georgia sales tax is charged when required for purchases delivered to or picked up in Georgia. A qualifying reseller may provide a valid Georgia resale certificate before the transaction is finalized. Resale documentation is subject to verification and must be accepted before tax-exempt treatment can be applied.",
  },
  {
    question: "How does the trade-up and buyback program work?",
    answer:
      "Quest Luxo can evaluate watches previously acquired through us, and other eligible watches, for a future trade-up or buyback opportunity. Any value is determined at the time of the transaction based on the exact watch, condition, completeness, service history, current market demand, liquidity, and our available exit path. A prior purchase does not guarantee a fixed future value or automatic repurchase.",
  },
  {
    question: "How does consignment work?",
    answer:
      "For eligible watches, Quest Luxo may offer consignment rather than an immediate purchase. We review the watch, documentation, condition, ownership, desired net proceeds, and current market before accepting a consignment. If accepted, the listing strategy, asking range, fees, insurance, custody, payment timing, and authorization terms are documented before the watch is marketed.",
  },
  {
    question: "Are watches authenticated and inspected?",
    answer:
      "Every transaction is handled on a reference-specific basis. Quest Luxo evaluates the seller, reference, configuration, condition, completeness, and available documentation before presenting a watch. When appropriate, additional third-party inspection, watchmaker review, timing checks, pressure testing, or manufacturer service verification may be recommended. No website description should replace inspection of the specific watch being purchased.",
  },
  {
    question: "How long does sourcing take?",
    answer:
      "There is no universal sourcing timeline. Common references may surface quickly, while rare configurations, highly allocated pieces, unusual sizes, discontinued references, or strict condition requirements can take longer. We would rather wait for a suitable example than pressure a client into the wrong watch.",
  },
  {
    question: "What does condition and completeness mean?",
    answer:
      "Condition includes the case, bezel, crystal, dial, hands, bracelet or strap, clasp, movement performance, refinishing history, and visible wear. Completeness can include the original box, warranty card or papers, links, tags, accessories, service records, and other reference-specific items. These factors can materially affect value, liquidity, and long-term ownership experience.",
  },
  {
    question: "Do you provide a warranty or service coverage?",
    answer:
      "Warranty and service coverage depend on the specific watch and transaction. A watch may carry remaining manufacturer coverage, dealer coverage, third-party coverage, or no transferable warranty at all. Quest Luxo will identify known coverage before closing when documentation is available and will not represent unverified coverage as guaranteed.",
  },
  {
    question: "Can I cancel a sourcing request or return a sourced watch?",
    answer:
      "Once a sourcing mandate is activated with a signed agreement and deposit, a buyer-requested cancellation or withdrawal may result in forfeiture of the sourcing deposit as stated in the agreement. Return and refund rights for a completed purchase depend on the specific transaction and any third-party seller terms. Do not assume a retail-style return window applies to a privately sourced watch. All transaction-specific terms are confirmed in writing before final payment.",
  },
  {
    question: "Can Quest Luxo source watches that are not shown on the website?",
    answer:
      "Yes. The website represents our expanding intelligence and reference catalog, not a limit on what we can source. If a watch, variation, vintage reference, independent maker, or configuration is not listed, use Begin Your Quest and describe exactly what you are seeking.",
  },
  {
    question: "What information helps you source the right watch faster?",
    answer:
      "The most useful request includes the exact reference if known, preferred dial and material, bracelet or strap preference, wrist size, condition tolerance, box-and-papers requirement, budget, target timing, and intended role such as daily wear, dress, travel, sport, collecting, networking, or a milestone purchase.",
  },
];

/** schema.org FAQPage built from the same questions and answers the page renders. */
export function clientFaqStructuredData(pageUrl: string) {
  const url = pageUrl.split("#")[0];
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    url,
    mainEntity: clientFaqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
