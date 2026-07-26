/**
 * TrailingStopManager.js
 * Manages trailing stop loss for trades
 */

class TrailingStopManager {
  
  /**
   * Initialize trailing stop for a trade
   * @param {Object} trade - Trade object
   * @param {number} trailAmount - Trail distance (points or percentage)
   * @param {boolean} isPercent - Whether trail amount is percentage
   * @returns {Object} Trade with trailing stop initialized
   */
  initializeTrailingStop(trade, trailAmount, isPercent = false) {
    return {
      ...trade,
      trailingStop: {
        enabled: true,
        trailAmount: trailAmount,
        isPercent: isPercent,
        highestPrice: trade.entry,
        lowestPrice: trade.entry,
        trailingStopPrice: trade.stopLoss,
        lastUpdateTime: Date.now()
      }
    };
  }

  /**
   * Update trailing stop based on current price
   * @param {Object} trade - Trade with trailing stop
   * @param {number} currentPrice - Current market price
   * @returns {Object} Updated trade
   */
  updateTrailingStop(trade, currentPrice) {
    if (!trade.trailingStop || !trade.trailingStop.enabled) {
      return trade;
    }

    const ts = trade.trailingStop;

    if (trade.type === "CALL") {
      // For CALL trades, update highest price
      if (currentPrice > ts.highestPrice) {
        ts.highestPrice = currentPrice;
        
        // Calculate new trailing stop
        const trailValue = ts.isPercent 
          ? (currentPrice * ts.trailAmount) / 100
          : ts.trailAmount;
        
        const newStopLoss = currentPrice - trailValue;
        
        // Only move stop loss up, never down
        if (newStopLoss > ts.trailingStopPrice) {
          ts.trailingStopPrice = newStopLoss;
          trade.stopLoss = newStopLoss;
        }
      }
    } else if (trade.type === "PUT") {
      // For PUT trades, update lowest price
      if (currentPrice < ts.lowestPrice) {
        ts.lowestPrice = currentPrice;
        
        // Calculate new trailing stop
        const trailValue = ts.isPercent
          ? (currentPrice * ts.trailAmount) / 100
          : ts.trailAmount;
        
        const newStopLoss = currentPrice + trailValue;
        
        // Only move stop loss down, never up
        if (newStopLoss < ts.trailingStopPrice) {
          ts.trailingStopPrice = newStopLoss;
          trade.stopLoss = newStopLoss;
        }
      }
    }

    ts.lastUpdateTime = Date.now();
    return trade;
  }

  /**
   * Check if trailing stop is triggered
   * @param {Object} trade - Trade with trailing stop
   * @param {number} currentPrice - Current price
   * @returns {Object} Stop check result
   */
  checkTrailingStop(trade, currentPrice) {
    const result = {
      stopTriggered: false,
      reason: null
    };

    if (!trade.trailingStop || !trade.trailingStop.enabled) {
      return result;
    }

    const ts = trade.trailingStop;

    if (trade.type === "CALL" && currentPrice <= ts.trailingStopPrice) {
      result.stopTriggered = true;
      result.reason = `Trailing SL hit at ₹${ts.trailingStopPrice}`;
      result.exitPrice = ts.trailingStopPrice;
    } else if (trade.type === "PUT" && currentPrice >= ts.trailingStopPrice) {
      result.stopTriggered = true;
      result.reason = `Trailing SL hit at ₹${ts.trailingStopPrice}`;
      result.exitPrice = ts.trailingStopPrice;
    }

    return result;
  }

  /**
   * Get trailing stop info for display
   * @param {Object} trade - Trade with trailing stop
   * @returns {Object} Trailing stop info
   */
  getTrailingStopInfo(trade) {
    if (!trade.trailingStop || !trade.trailingStop.enabled) {
      return null;
    }

    const ts = trade.trailingStop;
    return {
      enabled: true,
      trailAmount: ts.trailAmount,
      isPercent: ts.isPercent,
      currentStopLoss: ts.trailingStopPrice,
      highestPrice: ts.highestPrice,
      lowestPrice: ts.lowestPrice,
      priceMovement: Math.abs(ts.highestPrice - ts.lowestPrice)
    };
  }

  /**
   * Calculate break-even stop
   * @param {Object} trade - Trade object
   * @param {number} currentPrice - Current market price
   * @returns {number} Break-even stop loss price
   */
  calculateBreakEvenStop(trade, currentPrice) {
    if (trade.type === "CALL") {
      // Add small buffer to entry for CALL
      return trade.entry + 1;
    } else {
      // Subtract small buffer from entry for PUT
      return trade.entry - 1;
    }
  }

  /**
   * Move stop loss to break-even when profit is secured
   * @param {Object} trade - Trade object
   * @param {number} profitTarget - Profit amount to trigger BE
   * @param {number} currentPrice - Current market price
   * @returns {Object} Updated trade
   */
  moveToBreakEven(trade, profitTarget, currentPrice) {
    const currentProfitLoss = trade.type === "CALL" 
      ? (currentPrice - trade.entry) * trade.quantity
      : (trade.entry - currentPrice) * trade.quantity;

    if (currentProfitLoss >= profitTarget) {
      const beStop = this.calculateBreakEvenStop(trade, currentPrice);
      trade.stopLoss = beStop;
      trade.breakEvenActivated = true;
      
      return trade;
    }

    return trade;
  }
}

module.exports = TrailingStopManager;
