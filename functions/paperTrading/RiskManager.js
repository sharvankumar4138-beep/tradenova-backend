/**
 * RiskManager.js
 * Manages risk parameters and validates account status
 */

class RiskManager {
  
  /**
   * Check if account can place new trade
   * @param {Object} account - User account info
   * @returns {Object} Risk check result
   */
  canTrade(account) {
    const result = {
      canTrade: true,
      reasons: [],
      risk: "LOW"
    };

    if (!account) {
      result.canTrade = false;
      result.reasons.push("Invalid account object");
      return result;
    }

    // Check daily loss limit
    if (account.dailyLoss >= account.maxDailyLoss) {
      result.canTrade = false;
      result.reasons.push(
        `Daily loss ₹${account.dailyLoss} >= max ₹${account.maxDailyLoss}`
      );
    }

    // Check total trades limit
    if (account.totalTrades >= account.maxTrades) {
      result.canTrade = false;
      result.reasons.push(
        `Total trades ${account.totalTrades} >= max ${account.maxTrades}`
      );
    }

    // Check open positions limit
    if (account.openPositions >= account.maxOpenPositions) {
      result.canTrade = false;
      result.reasons.push(
        `Open positions ${account.openPositions} >= max ${account.maxOpenPositions}`
      );
    }

    // Check margin availability
    if (account.availableMargin <= 0) {
      result.canTrade = false;
      result.reasons.push("Insufficient margin");
    }

    // Risk assessment
    result.risk = this.assessRiskLevel(account);

    return result;
  }

  /**
   * Assess current risk level
   * @param {Object} account
   * @returns {string} LOW, MEDIUM, HIGH
   */
  assessRiskLevel(account) {
    const dailyLossPercent = (account.dailyLoss / account.maxDailyLoss) * 100;
    const tradesPercent = (account.totalTrades / account.maxTrades) * 100;
    const positionsPercent = (account.openPositions / account.maxOpenPositions) * 100;

    const avgRisk = (dailyLossPercent + tradesPercent + positionsPercent) / 3;

    if (avgRisk >= 80) return "HIGH";
    if (avgRisk >= 50) return "MEDIUM";
    return "LOW";
  }

  /**
   * Calculate position size based on risk management
   * @param {Object} params - Parameters
   * @param {number} params.accountBalance - Total account balance
   * @param {number} params.riskPercent - Risk per trade (0.5-2%)
   * @param {number} params.entryPrice - Entry price
   * @param {number} params.stopLoss - Stop loss price
   * @returns {Object} Position size info
   */
  calculatePositionSize(params) {
    const {
      accountBalance,
      riskPercent = 1,
      entryPrice,
      stopLoss
    } = params;

    const riskAmount = (accountBalance * riskPercent) / 100;
    const priceDistance = Math.abs(entryPrice - stopLoss);

    if (priceDistance === 0) {
      return { error: "Entry and SL cannot be same" };
    }

    const quantity = Math.floor(riskAmount / priceDistance);
    const maxLoss = quantity * priceDistance;

    return {
      quantity: quantity,
      riskAmount: riskAmount,
      maxLossAtSL: maxLoss,
      priceDistance: priceDistance,
      riskPercent: riskPercent
    };
  }

  /**
   * Check if drawdown exceeds limit
   * @param {Object} account
   * @param {number} maxDrawdownPercent - Max allowed drawdown (default 15%)
   * @returns {boolean}
   */
  isDrawdownExceeded(account, maxDrawdownPercent = 15) {
    const drawdown = ((account.initialBalance - account.currentBalance) / 
                      account.initialBalance) * 100;
    return drawdown > maxDrawdownPercent;
  }

  /**
   * Get risk recommendations
   * @param {Object} account
   * @returns {Array} Recommendations
   */
  getRiskRecommendations(account) {
    const recommendations = [];

    const dailyLossPercent = (account.dailyLoss / account.maxDailyLoss) * 100;
    if (dailyLossPercent > 75) {
      recommendations.push("⚠️ Daily loss near limit - consider reducing position sizes");
    }

    if (account.openPositions >= account.maxOpenPositions * 0.8) {
      recommendations.push("⚠️ Approaching max open positions");
    }

    if (this.assessRiskLevel(account) === "HIGH") {
      recommendations.push("⚠️ High risk level - wait for better opportunities");
    }

    if (account.availableMargin < account.marginRequired * 1.5) {
      recommendations.push("⚠️ Margin buffer getting tight");
    }

    return recommendations;
  }
}

module.exports = RiskManager;
