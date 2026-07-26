/**
 * DecisionEngine.js
 * Converts AI score to trading decision
 * 
 * Decision Logic:
 * CALL BUY (90+): Strong upside potential
 * PUT BUY (<=30): Strong downside potential
 * WAIT: Unclear direction
 */

class DecisionEngine {
  
  /**
   * Make trading decision based on AI score
   * @param {number} score - AI score (0-100)
   * @param {Object} options - Additional parameters
   * @param {number} options.callThreshold - Score for CALL (default: 90)
   * @param {number} options.putThreshold - Score for PUT (default: 30)
   * @returns {string} Decision: "CALL BUY", "PUT BUY", "WAIT"
   */
  decide(score, options = {}) {
    const callThreshold = options.callThreshold || 90;
    const putThreshold = options.putThreshold || 30;

    if (typeof score !== 'number' || score < 0 || score > 100) {
      throw new Error("Score must be a number between 0-100");
    }

    if (score >= callThreshold) {
      return "CALL BUY";
    }

    if (score <= putThreshold) {
      return "PUT BUY";
    }

    return "WAIT";
  }

  /**
   * Make decision with confidence level
   * @param {number} score - AI score
   * @param {string} confidence - HIGH, MEDIUM, LOW
   * @returns {Object} Decision with confidence
   */
  decideWithConfidence(score, confidence) {
    const decision = this.decide(score);
    
    return {
      decision: decision,
      confidence: confidence,
      score: score,
      shouldTrade: confidence === "HIGH" && decision !== "WAIT"
    };
  }

  /**
   * Get decision explanation
   * @param {string} decision
   * @returns {string} Explanation text
   */
  getExplanation(decision) {
    const explanations = {
      "CALL BUY": "Strong bullish signal detected. Consider buying CALL options.",
      "PUT BUY": "Strong bearish signal detected. Consider buying PUT options.",
      "WAIT": "Signal is unclear. Wait for better confirmation."
    };
    
    return explanations[decision] || "Unknown decision";
  }

  /**
   * Get recommended action with risk info
   * @param {number} score
   * @param {string} confidence
   * @returns {Object} Action recommendation
   */
  getRecommendation(score, confidence) {
    const decision = this.decide(score);
    const explanation = this.getExplanation(decision);
    
    return {
      decision: decision,
      confidence: confidence,
      explanation: explanation,
      actionRequired: confidence === "HIGH" && decision !== "WAIT",
      score: score
    };
  }
}

module.exports = DecisionEngine;
