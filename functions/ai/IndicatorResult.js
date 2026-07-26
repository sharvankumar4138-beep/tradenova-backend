/**
 * IndicatorResult.js
 * Holds all indicator values for AI scoring
 */

class IndicatorResult {
  constructor() {
    // Technical Indicators
    this.ema = 0;           // Exponential Moving Average
    this.rsi = 0;           // Relative Strength Index (0-100)
    this.macd = 0;          // MACD Signal (-100 to 100)
    this.vwap = 0;          // Volume Weighted Average Price
    this.volume = 0;        // Volume analysis (-100 to 100)
    
    // Price Action
    this.priceAction = 0;   // Candle pattern score (-100 to 100)
    this.marketStructure = 0; // Trend structure (-100 to 100)
    this.supportResistance = 0; // S/R levels (-100 to 100)
    this.retest = 0;        // Retest confirmation (-100 to 100)
    
    // Risk Metrics
    this.atr = 0;           // Average True Range
    this.gap = 0;           // Gap analysis (-100 to 100)
    this.news = 0;          // News sentiment (-100 to 100)
    
    // Metadata
    this.timestamp = Date.now();
    this.symbol = "";
    this.timeframe = ""; // 1m, 5m, 15m, 1h, 4h, 1d
  }

  /**
   * Validate all indicators are within acceptable range
   * @returns {boolean}
   */
  isValid() {
    const indicators = [
      this.ema, this.rsi, this.macd, this.vwap, this.volume,
      this.priceAction, this.marketStructure, this.supportResistance,
      this.retest, this.atr, this.gap, this.news
    ];
    
    return indicators.every(val => typeof val === 'number' && !isNaN(val));
  }

  /**
   * Get all indicator values as array
   * @returns {number[]}
   */
  toArray() {
    return [
      this.ema, this.rsi, this.macd, this.vwap, this.volume,
      this.priceAction, this.marketStructure, this.supportResistance,
      this.retest, this.atr, this.gap, this.news
    ];
  }

  /**
   * Get all indicator values as object
   * @returns {Object}
   */
  toObject() {
    return {
      ema: this.ema,
      rsi: this.rsi,
      macd: this.macd,
      vwap: this.vwap,
      volume: this.volume,
      priceAction: this.priceAction,
      marketStructure: this.marketStructure,
      supportResistance: this.supportResistance,
      retest: this.retest,
      atr: this.atr,
      gap: this.gap,
      news: this.news
    };
  }
}

module.exports = IndicatorResult;
