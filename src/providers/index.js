const { aggregatorProvider } = require("./aggregatorProvider");
const { localBusinessProvider } = require("./localBusinessProvider");
const { sampleOpportunityProvider } = require("./sampleOpportunityProvider");

function getProviders(mode) {
  if (mode === "sample") {
    return [sampleOpportunityProvider];
  }

  return [aggregatorProvider, localBusinessProvider, sampleOpportunityProvider];
}

module.exports = { getProviders };
