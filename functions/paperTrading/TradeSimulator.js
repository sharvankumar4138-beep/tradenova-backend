/**
 * TradeSimulator.js
 * Simulates paper trades without real broker execution
 * Perfect for backtesting and demo trading
 */

class TradeSimulator {
  
  /**
   * Create simulated trade from signal
   * @param {Object} signal - Trading signal
   * @param {Object} tradeParams - Trade parameters
   * @returns {Object} Simulated trade record
   */
  simulate(signal, tradeParams = {}) {
    const tradeId = this.generateTradeId();
    
    const trade = {
      tradeId: tradeId,
      status: "OPEN",
      type: signal.signal === "CALL BUY" ? "CALL" : "PUT",
      signal: signal.signal,
      aiScore: signal.aiScore,
      confidence: signal.confidence,
      
      // Entry details
      entry: signal.tradeLevel?.entry || tradeParams.entry || 0,
      entryTime: new Date().toISOString(),
      
      // Risk management
      stopLoss: signal.tradeLevel?.stopLoss || tradeParams.stopLoss || 0,
      target: signal.tradeLevel?.target || tradeParams.target || 0,
      
      // Position details
      quantity: tradeParams.quantity || 1,
      leverage: tradeParams.leverage || 1,
      
      // P&L
      profit: 0,
      loss: 0,
      profitLossPercent: 0,
      
      // Metadata
      symbol: signal.symbol,
      timeframe: signal.timeframe,
      createdAt: Date.now()
    };

    return trade;
  }

  /**
   * Update trade with current price
   * @param {Object} trade - Trade object
   * @param {number} currentPrice - Current market price
   * @returns {Object} Updated trade
   */
  updateTrade(trade, currentPrice) {
    if (trade.status !== "OPEN") {
      return trade;
    }

    const priceDiff = currentPrice - trade.entry;
    const profitLoss = (priceDiff * trade.quantity);
    const profitLossPercent = ((priceDiff / trade.entry) * 100).toFixed(2);

    // Check if hit stop loss
    if (trade.type === "CALL" && currentPrice <= trade.stopLoss) {
      return this.closeTrade(trade, trade.stopLoss, "STOPPED_OUT");
    }

    if (trade.type === "PUT" && currentPrice >= trade.stopLoss) {
      return this.closeTrade(trade, trade.stopLoss, "STOPPED_OUT");
    }

    // Check if hit target
    if (trade.type === "CALL" && currentPrice >= trade.target) {
      return this.closeTrade(trade, trade.target, "TARGET_HIT");
    }

    if (trade.type === "PUT" && currentPrice <= trade.target) {
      return this.closeTrade(trade, trade.target, "TARGET_HIT");
    }

    // Update running P&L
    trade.profit = profitLoss > 0 ? profitLoss : 0;
    trade.loss = profitLoss < 0 ? Math.abs(profitLoss) : 0;
    trade.profitLossPercent = parseFloat(profitLossPercent);
    trade.currentPrice = currentPrice;

    return trade;
  }

  /**
   * Close a trade
   * @param {Object} trade - Trade to close
   * @param {number} exitPrice - Price at exit
   * @param {string} reason - Reason for closure
   * @returns {Object} Closed trade
   */
  closeTrade(trade, exitPrice, reason = "MANUAL") {
    const priceDiff = exitPrice - trade.entry;
    const profitLoss = (priceDiff * trade.quantity);

    return {
      ...trade,
      status: "CLOSED",
      exitPrice: exitPrice,
      exitTime: new Date().toISOString(),
      closeReason: reason,
      profit: profitLoss > 0 ? profitLoss : 0,
      loss: profitLoss < 0 ? Math.abs(profitLoss) : 0,
      profitLossPercent: ((priceDiff / trade.entry) * 100).toFixed(2),
      result: profitLoss > 0 ? "WIN" : profitLoss < 0 ? "LOSS" : "BREAKEVEN"
    };
  }

  /**
   * Batch simulate trades
   * @param {Array} signals - Array of signals
   * @param {Object} params - Trade parameters
   * @returns {Array} Simulated trades
   */
  simulateBatch(signals, params = {}) {
    return signals.map(signal => this.simulate(signal, params));
  }

  /**
   * Generate unique trade ID
   * @returns {string} Trade ID
   */
  generateTradeId() {
    return `TRADE_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get trade statistics
   * @param {Array} closedTrades - Array of closed trades
   * @returns {Object} Trade statistics
   */
  getTradeStats(closedTrades) {
    if (!closedTrades || closedTrades.length === 0) {
      return {
        totalTrades: 0,
        wins: 0,
        losses: 0,
        winRate: 0,
        totalProfit: 0,
        totalLoss: 0,
        netProfit: 0,
        avgWin: 0,
        avgLoss: 0,
        profitFactor: 0
      };
    }

    const wins = closedTrades.filter(t => t.result === "WIN");
    const losses = closedTrades.filter(t => t.result === "LOSS");
    
    const totalProfit = wins.reduce((sum, t) => sum + t.profit, 0);
    const totalLoss = losses.reduce((sum, t) => sum + t.loss, 0);

    return {
      totalTrades: closedTrades.length,
      wins: wins.length,
      losses: losses.length,
      winRate: ((wins.length / closedTrades.length) * 100).toFixed(2),
      totalProfit: totalProfit.toFixed(2),
      totalLoss: totalLoss.toFixed(2),
      netProfit: (totalProfit - totalLoss).toFixed(2),
      avgWin: wins.length > 0 ? (totalProfit / wins.length).toFixed(2) : 0,
      avgLoss: losses.length > 0 ? (totalLoss / losses.length).toFixed(2) : 0,
      profitFactor: totalLoss > 0 ? (totalProfit / totalLoss).toFixed(2) : totalProfit > 0 ? "Infinity" : 0
    };
  }
}

module.exports = TradeSimulator;
