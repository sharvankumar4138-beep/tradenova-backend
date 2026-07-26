/**
 * SignalValidator.js
 * Validates if a signal meets minimum criteria for trading
 */

class SignalValidator {
  
  /**
   * Validate signal before execution
   * @param {Object} signal - Generated AI signal
   * @param {Object} options - Validation rules
   * @returns {Object} Validation result
   */
  validate(signal, options = {}) {
    const minScore = options.minScore || 85;
    const minConfidence = options.minConfidence || "MEDIUM";
    const allowWait = options.allowWait || false;

    const result = {
      isValid: true,
      errors: [],
      warnings: [],
      signal: signal
    };

    // Check if signal is missing or error
    if (!signal || signal.error) {
      result.isValid = false;
      result.errors.push("Invalid or error signal received");
      return result;
    }

    // Check AI score threshold
    if (signal.aiScore < minScore) {
      result.isValid = false;
      result.errors.push(`Score ${signal.aiScore} below minimum ${minScore}`);
    }

    // Check confidence level
    const confidenceRanking = { LOW: 1, MEDIUM: 2, HIGH: 3 };
    if (confidenceRanking[signal.confidence] < confidenceRanking[minConfidence]) {
      result.isValid = false;
      result.errors.push(`Confidence ${signal.confidence} below required ${minConfidence}`);
    }

    // Check if WAIT decision
    if (signal.signal === "WAIT" && !allowWait) {
      result.isValid = false;
      result.errors.push("WAIT signal - insufficient directional bias");
    }

    // Warnings
    if (signal.confidence === "LOW") {
      result.warnings.push("Low confidence - indicators not aligned");
    }

    if (Math.abs(signal.aiScore - 50) < 10) {
      result.warnings.push("Score near neutral zone - use with caution");
    }

    return result;
  }

  /**
   * Batch validate multiple signals
   * @param {Array} signals - Array of signals
   * @param {Object} options - Validation options
   * @returns {Object} Batch validation result
   */
  validateBatch(signals, options = {}) {
    const results = signals.map(signal => this.validate(signal, options));
    
    return {
      total: signals.length,
      valid: results.filter(r => r.isValid).length,
      invalid: results.filter(r => !r.isValid).length,
      details: results
    };
  }

  /**
   * Check if multiple confirmations exist
   * @param {Object} signal - Signal object
   * @param {number} minConfirmations - Minimum required
   * @returns {boolean}
   */
  hasMultipleConfirmations(signal, minConfirmations = 2) {
    if (!signal.indicators) return false;

    const indicators = signal.indicators;
    let bullishCount = 0;
    let bearishCount = 0;

    // Check bullish indicators
    if (indicators.rsi > 60) bullishCount++;
    if (indicators.macd > 0) bullishCount++;
    if (indicators.priceAction > 0) bullishCount++;
    if (indicators.volume > 0) bullishCount++;

    // Check bearish indicators
    if (indicators.rsi < 40) bearishCount++;
    if (indicators.macd < 0) bearishCount++;
    if (indicators.priceAction < 0) bearishCount++;
    if (indicators.volume < 0) bearishCount++;

    const maxCount = Math.max(bullishCount, bearishCount);
    return maxCount >= minConfirmations;
  }
}

module.exports = SignalValidator;
