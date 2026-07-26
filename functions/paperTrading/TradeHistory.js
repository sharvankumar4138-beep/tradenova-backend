/**
 * TradeHistory.js
 * Manages trade history and statistics
 */

class TradeHistory {
  
  /**
   * Add trade to history
   * @param {Object} trade - Closed trade
   * @param {Array} history - Existing history
   * @returns {Array} Updated history
   */
  addTrade(trade, history = []) {
    if (trade.status !== "CLOSED") {
      return history;
    }

    const historyRecord = {
      ...trade,
      addedAt: Date.now()
    };

    return [...history, historyRecord];
  }

  /**
   * Get trades by date range
   * @param {Array} history - Trade history
   * @param {number} startDate - Start timestamp
   * @param {number} endDate - End timestamp
   * @returns {Array} Filtered trades
   */
  getTradesByDateRange(history, startDate, endDate) {
    return history.filter(trade => {
      const tradeTime = new Date(trade.exitTime).getTime();
      return tradeTime >= startDate && tradeTime <= endDate;
    });
  }

  /**
   * Get trades by type
   * @param {Array} history - Trade history
   * @param {string} type - CALL or PUT
   * @returns {Array} Filtered trades
   */
  getTradesByType(history, type) {
    return history.filter(trade => trade.type === type);
  }

  /**
   * Get winning trades
   * @param {Array} history - Trade history
   * @returns {Array} Winning trades
   */
  getWinningTrades(history) {
    return history.filter(trade => trade.result === "WIN");
  }

  /**
   * Get losing trades
   * @param {Array} history - Trade history
   * @returns {Array} Losing trades
   */
  getLosingTrades(history) {
    return history.filter(trade => trade.result === "LOSS");
  }

  /**
   * Get longest winning streak
   * @param {Array} history - Trade history
   * @returns {Object} Streak info
   */
  getLongestWinStreak(history) {
    let maxStreak = 0;
    let currentStreak = 0;
    let startIndex = 0;
    let bestStartIndex = 0;

    for (let i = 0; i < history.length; i++) {
      if (history[i].result === "WIN") {
        if (currentStreak === 0) {
          startIndex = i;
        }
        currentStreak++;

        if (currentStreak > maxStreak) {
          maxStreak = currentStreak;
          bestStartIndex = startIndex;
        }
      } else {
        currentStreak = 0;
      }
    }

    return {
      winStreak: maxStreak,
      startTrade: bestStartIndex < history.length ? history[bestStartIndex].tradeId : null,
      endTrade: bestStartIndex + maxStreak - 1 < history.length 
        ? history[bestStartIndex + maxStreak - 1].tradeId 
        : null
    };
  }

  /**
   * Get consecutive losing streak
   * @param {Array} history - Trade history
   * @returns {Object} Streak info
   */
  getLongestLoseStreak(history) {
    let maxStreak = 0;
    let currentStreak = 0;
    let startIndex = 0;
    let bestStartIndex = 0;

    for (let i = 0; i < history.length; i++) {
      if (history[i].result === "LOSS") {
        if (currentStreak === 0) {
          startIndex = i;
        }
        currentStreak++;

        if (currentStreak > maxStreak) {
          maxStreak = currentStreak;
          bestStartIndex = startIndex;
        }
      } else {
        currentStreak = 0;
      }
    }

    return {
      loseStreak: maxStreak,
      startTrade: bestStartIndex < history.length ? history[bestStartIndex].tradeId : null,
      endTrade: bestStartIndex + maxStreak - 1 < history.length 
        ? history[bestStartIndex + maxStreak - 1].tradeId 
        : null
    };
  }

  /**
   * Calculate performance metrics
   * @param {Array} history - Trade history
   * @returns {Object} Performance metrics
   */
  calculateMetrics(history) {
    if (!history || history.length === 0) {
      return this.getEmptyMetrics();
    }

    const wins = this.getWinningTrades(history);
    const losses = this.getLosingTrades(history);

    const totalProfit = wins.reduce((sum, t) => sum + t.profit, 0);
    const totalLoss = losses.reduce((sum, t) => sum + t.loss, 0);
    const netProfit = totalProfit - totalLoss;

    const avgWin = wins.length > 0 ? totalProfit / wins.length : 0;
    const avgLoss = losses.length > 0 ? totalLoss / losses.length : 0;

    // Calculate Expectancy: Average Win - (Win% × Avg Loss)
    const winRate = wins.length / history.length;
    const lossRate = losses.length / history.length;
    const expectancy = avgWin - (winRate * avgLoss);

    // Calculate Risk-Reward Ratio
    const riskRewardRatio = avgLoss > 0 ? avgWin / avgLoss : 0;

    return {
      totalTrades: history.length,
      winningTrades: wins.length,
      losingTrades: losses.length,
      breakEvenTrades: history.length - wins.length - losses.length,
      winRate: ((wins.length / history.length) * 100).toFixed(2) + "%",
      lossRate: ((losses.length / history.length) * 100).toFixed(2) + "%",
      totalProfit: totalProfit.toFixed(2),
      totalLoss: totalLoss.toFixed(2),
      netProfit: netProfit.toFixed(2),
      avgWin: avgWin.toFixed(2),
      avgLoss: avgLoss.toFixed(2),
      profitFactor: totalLoss > 0 ? (totalProfit / totalLoss).toFixed(2) : "∞",
      expectancy: expectancy.toFixed(2),
      riskRewardRatio: riskRewardRatio.toFixed(2),
      consecutiveWins: this.getLongestWinStreak(history).winStreak,
      consecutiveLosses: this.getLongestLoseStreak(history).loseStreak
    };
  }

  /**
   * Get empty metrics template
   * @returns {Object}
   */
  getEmptyMetrics() {
    return {
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      breakEvenTrades: 0,
      winRate: "0%",
      lossRate: "0%",
      totalProfit: "0",
      totalLoss: "0",
      netProfit: "0",
      avgWin: "0",
      avgLoss: "0",
      profitFactor: "0",
      expectancy: "0",
      riskRewardRatio: "0",
      consecutiveWins: 0,
      consecutiveLosses: 0
    };
  }

  /**
   * Get best trading hour
   * @param {Array} history - Trade history
   * @returns {Object} Best hour with stats
   */
  getBestTradingHour(history) {
    const hourStats = {};

    history.forEach(trade => {
      const hour = new Date(trade.exitTime).getHours();
      if (!hourStats[hour]) {
        hourStats[hour] = { wins: 0, losses: 0, total: 0, profit: 0 };
      }

      hourStats[hour].total++;
      if (trade.result === "WIN") {
        hourStats[hour].wins++;
        hourStats[hour].profit += trade.profit;
      } else {
        hourStats[hour].losses++;
        hourStats[hour].profit -= trade.loss;
      }
    });

    let bestHour = null;
    let bestWinRate = -1;

    Object.entries(hourStats).forEach(([hour, stats]) => {
      const winRate = stats.total > 0 ? stats.wins / stats.total : 0;
      if (winRate > bestWinRate) {
        bestWinRate = winRate;
        bestHour = hour;
      }
    });

    return bestHour ? hourStats[bestHour] : null;
  }

  /**
   * Export trades to CSV format
   * @param {Array} history - Trade history
   * @returns {string} CSV data
   */
  exportToCSV(history) {
    const headers = [
      "Trade ID", "Type", "Signal", "Entry", "Exit", "SL", "Target",
      "Entry Time", "Exit Time", "Profit", "Loss", "Result"
    ];

    const rows = history.map(trade => [
      trade.tradeId,
      trade.type,
      trade.signal,
      trade.entry,
      trade.exitPrice || "-",
      trade.stopLoss,
      trade.target,
      trade.entryTime,
      trade.exitTime || "-",
      trade.profit,
      trade.loss,
      trade.result || "OPEN"
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(","))
      .join("\n");

    return csvContent;
  }
}

module.exports = TradeHistory;
