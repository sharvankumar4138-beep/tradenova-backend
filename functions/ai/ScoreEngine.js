/**
 * ScoreEngine.js
 * Calculates AI score from indicator values
 * 
 * Score Range: 0-100
 * 90-100: STRONG CALL
 * 70-89: MODERATE CALL
 * 60-69: WEAK CALL
 * 40-59: NEUTRAL
 * 30-39: WEAK PUT
 * 10-29: MODERATE PUT
 * 0-9: STRONG PUT
 */

class ScoreEngine {
  
  /**
   * Calculate overall AI score from indicators
   * @param {IndicatorResult} indicator
   * @returns {number} Score 0-100
   */
  calculate(indicator) {
    if (!indicator || !indicator.isValid()) {
      throw new Error("Invalid indicator object");
    }

    const values = indicator.toArray();
    
    // Weighted scoring for different indicators
    const weights = {
      ema: 1.0,              // Equal weight
      rsi: 1.0,
      macd: 1.0,
      vwap: 1.0,
      volume: 0.9,
      priceAction: 1.2,      // Higher weight for price action
      marketStructure: 1.2,  // Higher weight for market structure
      supportResistance: 1.0,
      retest: 1.1,           // Retest confirmation is important
      atr: 0.8,              // Less critical
      gap: 0.7,              // Gap info is supplementary
      news: 0.6               // News is lowest priority
    };

    const weightArray = Object.values(weights);
    let weightedSum = 0;
    let weightTotal = 0;

    for (let i = 0; i < values.length; i++) {
      // Normalize indicator to 0-100 range if needed
      let normalizedValue = this.normalizeValue(values[i]);
      weightedSum += normalizedValue * weightArray[i];
      weightTotal += weightArray[i];
    }

    const score = Math.round(weightedSum / weightTotal);
    
    // Clamp score between 0-100
    return Math.max(0, Math.min(100, score));
  }

  /**
   * Normalize indicator value to 0-100 range
   * @param {number} value
   * @returns {number} Normalized value (0-100)
   */
  normalizeValue(value) {
    // If already in 0-100 range, return as is
    if (value >= 0 && value <= 100) {
      return value;
    }
    
    // For values outside 0-100, apply sigmoid function
    // to smoothly map to 0-100 range
    const sigmoid = 1 / (1 + Math.exp(-value / 50));
    return Math.round(sigmoid * 100);
  }

  /**
   * Get score category/interpretation
   * @param {number} score
   * @returns {string} Category name
   */
  getCategory(score) {
    if (score >= 90) return "STRONG_CALL";
    if (score >= 70) return "MODERATE_CALL";
    if (score >= 60) return "WEAK_CALL";
    if (score >= 40) return "NEUTRAL";
    if (score >= 30) return "WEAK_PUT";
    if (score >= 10) return "MODERATE_PUT";
    return "STRONG_PUT";
  }

  /**
   * Get color for score visualization
   * @param {number} score
   * @returns {string} Color code
   */
  getScoreColor(score) {
    if (score >= 90) return "#00FF00"; // Green
    if (score >= 70) return "#32CD32"; // Lime Green
    if (score >= 60) return "#90EE90"; // Light Green
    if (score >= 40) return "#FFD700"; // Gold
    if (score >= 30) return "#FFA500"; // Orange
    if (score >= 10) return "#FF6347"; // Tomato
    return "#FF0000"; // Red
  }

  /**
   * Get confidence level based on indicator consistency
   * @param {IndicatorResult} indicator
   * @returns {string} LOW, MEDIUM, HIGH
   */
  getConfidence(indicator) {
    const values = indicator.toArray();
    
    // Calculate standard deviation to check consistency
    const mean = values.reduce((a, b) => a + b) / values.length;
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2)) / values.length;
    const stdDev = Math.sqrt(variance);
    
    // Low std dev = high confidence (indicators agree)
    if (stdDev < 20) return "HIGH";
    if (stdDev < 35) return "MEDIUM";
    return "LOW";
  }
}

module.exports = ScoreEngine;
