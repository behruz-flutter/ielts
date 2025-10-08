import { feature, product, featureItem, pricedFeatureItem } from "atmn";

export const units = feature({
  id: "units",
  name: "IELTS Test Units",
  type: "single_use",
});

export const free = product({
  id: "free",
  name: "Free Trial",
  description: "Get a 7B bonus when you sign up for the first time.",
  is_default: true,
  items: [
    featureItem({
      feature_id: units.id,
      included_usage: 7,
      interval: "month",
    }),
  ],
});

export const oneShot = product({
  id: "one-shot",
  name: "One Shot",
  description: "Get your approximate score with one full exam or several single-section tests.",
  is_add_on: true,
  items: [
    pricedFeatureItem({
      feature_id: units.id,
      price: 20000,
      billing_units: 10,
      usage_model: "prepaid",
      display: {
        primary_text: "20,000 sums",
        secondary_text: "per 10B IELTS test units",
      },
    }),
  ],
});

export const quickPrep = product({
  id: "quick-prep",
  name: "Quick Preparation",
  description: "Enough for 4 full exams or dozens of single-section tests.",
  is_add_on: true,
  items: [
    pricedFeatureItem({
      feature_id: units.id,
      price: 60000,
      billing_units: 40,
      usage_model: "prepaid",
      display: {
        primary_text: "60,000 sums",
        secondary_text: "per 40B IELTS test units",
      },
    }),
  ],
});

export const fullPractice = product({
  id: "full-practice",
  name: "Full Practice",
  description: "Don't worry about units anymore. Take all the practice you need.",
  is_add_on: true,
  items: [
    pricedFeatureItem({
      feature_id: units.id,
      price: 120000,
      billing_units: 100,
      usage_model: "prepaid",
      display: {
        primary_text: "120,000 sums",
        secondary_text: "per 100B IELTS test units",
      },
    }),
  ],
});