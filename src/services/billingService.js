const { config } = require("../config");
const { getPlanCatalog, upgradePlan } = require("./userService");

function createCheckoutSession(user, planType) {
  const plans = getPlanCatalog();
  const plan = plans[planType];
  if (!plan || planType === "starter") {
    throw new Error("Choose a paid plan to upgrade.");
  }

  const checkoutUrl = `${config.baseUrl}/dashboard.html?billing=success&plan=${planType}`;
  return {
    provider: "stripe",
    configured: Boolean(config.stripeSecretKey),
    checkoutUrl,
    planType,
    amount: plan.price,
    note: config.stripeSecretKey
      ? "Replace this placeholder with a live Stripe Checkout session create call."
      : "Stripe secret key not configured. Returning a local upgrade link for development."
  };
}

function applyPlanUpgrade(userId, planType) {
  return upgradePlan(userId, planType);
}

module.exports = { createCheckoutSession, applyPlanUpgrade };
