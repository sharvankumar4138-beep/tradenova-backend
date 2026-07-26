/**
 * SignalEngine.js
 * Generates trading signals combining Score and Decision engines
 */

const ScoreEngine = require("./ScoreEngine");
const DecisionEngine = require("./DecisionEngine");

const scoreEngine = new ScoreEngine();
const decisionEngine = new DecisionEngine();

/**
 * Generate comprehensive AI signal
 * @param {IndicatorResult} indicator - Indicator values
 * @param {Object} options - Configuration options
 * @returns {Object} Complete signal with score and decision
 */
function generateSignal(indicator, options = {}) {
  try {
    // Calculate AI score
    const score = scoreEngine.calculate(indicator);

    // Get confidence level
    const confidence = scoreEngine.getConfidence(indicator);

    // Make trading decision
    const decision = decisionEngine.decide(score, options);

    // Get color and category
    const color = scoreEngine.getScoreColor(score);
    const category = scoreEngine.getCategory(score);

    return {
      aiScore: score,
      signal: decision,
      confidence: confidence,
      category: category,
      color: color,
      shouldTrade: confidence === "HIGH" && decision !== "WAIT",
      timestamp: indicator.timestamp,
      symbol: indicator.symbol,
      timeframe: indicator.timeframe,
      indicators: indicator.toObject()
    };
  } catch (error) {
    return {
      error: error.message,
      signal: "ERROR",
      aiScore: 0
    };
  }
}

/**
 * Generate signal with entry, stop loss, and target
 * @param {IndicatorResult} indicator
 * @param {Object} priceInfo - { currentPrice, atr }
 * @returns {Object} Signal with trade levels
 */
function generateSignalWithLevels(indicator, priceInfo) {
  const baseSignal = generateSignal(indicator);
  
  if (baseSignal.error) {
    return baseSignal;
  }

  const { currentPrice, atr } = priceInfo;
  const riskReward = 2; // 1:2 risk-reward ratio

  let tradeLevel = {
    entry: currentPrice,
    stopLoss: 0,
    target: 0
  };

  if (baseSignal.signal === "CALL BUY") {
    tradeLevel.stopLoss = currentPrice - atr;
    tradeLevel.target = currentPrice + (atr * riskReward);
  } else if (baseSignal.signal === "PUT BUY") {
    tradeLevel.stopLoss = currentPrice + atr;
    tradeLevel.target = currentPrice - (atr * riskReward);
  }

  return {
    ...baseSignal,
    tradeLevel: tradeLevel
  };
}

module.exports = {
  generateSignal,
  generateSignalWithLevels,
  scoreEngine,
  decisionEngine
};
