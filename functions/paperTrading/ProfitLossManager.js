/**
 * ProfitLossManager.js
 * Manages daily/weekly profit and loss limits
 */

class ProfitLossManager {
  
  /**
   * Initialize account with P&L settings
   * @param {Object} account - Account object
   * @returns {Object} Account with P&L tracking
   */
  initializeAccount(account) {
    return {
      ...account,
      profitLossTracking: {
        daily: {
          profit: 0,
          loss: 0,
          trades: 0,
          startTime: this.getTodayStart(),
          endTime: this.getTodayEnd()
        },
        weekly: {
          profit: 0,
          loss: 0,
          trades: 0,
          startTime: this.getWeekStart(),
          endTime: this.getWeekEnd()
        },
        monthly: {
          profit: 0,
          loss: 0,
          trades: 0,
          startTime: this.getMonthStart(),
          endTime: this.getMonthEnd()
        }
      }
    };
  }

  /**
   * Update P&L after trade close
   * @param {Object} account - Account with P&L tracking
   * @param {Object} trade - Closed trade
   * @returns {Object} Updated account
   */
  updateProfitLoss(account, trade) {
    if (trade.status !== "CLOSED") {
      return account;
    }

    const profitLoss = trade.result === "WIN" ? trade.profit : -trade.loss;
    const closeTime = new Date(trade.exitTime).getTime();

    // Update daily P&L
    account.profitLossTracking.daily.profit += trade.profit;
    account.profitLossTracking.daily.loss += trade.loss;
    account.profitLossTracking.daily.trades += 1;

    // Update weekly P&L
    account.profitLossTracking.weekly.profit += trade.profit;
    account.profitLossTracking.weekly.loss += trade.loss;
    account.profitLossTracking.weekly.trades += 1;

    // Update monthly P&L
    account.profitLossTracking.monthly.profit += trade.profit;
    account.profitLossTracking.monthly.loss += trade.loss;
    account.profitLossTracking.monthly.trades += 1;

    return account;
  }

  /**
   * Check if daily profit target is reached
   * @param {Object} account - Account object
   * @param {number} targetProfit - Daily profit target
   * @returns {Object} Check result
   */
  isDailyProfitTargetReached(account, targetProfit) {
    const dailyProfit = account.profitLossTracking.daily.profit;
    
    return {
      reached: dailyProfit >= targetProfit,
      currentProfit: dailyProfit,
      targetProfit: targetProfit,
      remaining: Math.max(0, targetProfit - dailyProfit)
    };
  }

  /**
   * Check if daily loss limit is exceeded
   * @param {Object} account - Account object
   * @param {number} maxLoss - Daily loss limit
   * @returns {Object} Check result
   */
  isDailyLossExceeded(account, maxLoss) {
    const dailyLoss = account.profitLossTracking.daily.loss;
    
    return {
      exceeded: dailyLoss > maxLoss,
      currentLoss: dailyLoss,
      maxLoss: maxLoss,
      remaining: Math.max(0, maxLoss - dailyLoss)
    };
  }

  /**
   * Get P&L summary for period
   * @param {Object} account - Account object
   * @param {string} period - daily, weekly, or monthly
   * @returns {Object} P&L summary
   */
  getPeriodSummary(account, period = "daily") {
    const tracking = account.profitLossTracking[period];
    const netProfit = tracking.profit - tracking.loss;
    const winRate = tracking.trades > 0 
      ? ((tracking.profit / (tracking.profit + tracking.loss)) * 100).toFixed(2)
      : 0;

    return {
      period: period,
      totalProfit: tracking.profit.toFixed(2),
      totalLoss: tracking.loss.toFixed(2),
      netProfit: netProfit.toFixed(2),
      trades: tracking.trades,
      winRate: winRate + "%",
      profitFactor: tracking.loss > 0 
        ? (tracking.profit / tracking.loss).toFixed(2) 
        : "∞"
    };
  }

  /**
   * Get all P&L summaries
   * @param {Object} account - Account object
   * @returns {Object} All summaries
   */
  getAllSummaries(account) {
    return {
      daily: this.getPeriodSummary(account, "daily"),
      weekly: this.getPeriodSummary(account, "weekly"),
      monthly: this.getPeriodSummary(account, "monthly")
    };
  }

  /**
   * Reset daily P&L at day end
   * @param {Object} account - Account object
   * @returns {Object} Updated account
   */
  resetDailyProfitLoss(account) {
    account.profitLossTracking.daily = {
      profit: 0,
      loss: 0,
      trades: 0,
      startTime: this.getTodayStart(),
      endTime: this.getTodayEnd()
    };
    return account;
  }

  /**
   * Get today's start timestamp
   * @returns {number} Timestamp
   */
  getTodayStart() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today.getTime();
  }

  /**
   * Get today's end timestamp
   * @returns {number} Timestamp
   */
  getTodayEnd() {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return today.getTime();
  }

  /**
   * Get week start timestamp (Monday)
   * @returns {number} Timestamp
   */
  getWeekStart() {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const weekStart = new Date(today.setDate(diff));
    weekStart.setHours(0, 0, 0, 0);
    return weekStart.getTime();
  }

  /**
   * Get week end timestamp (Sunday)
   * @returns {number} Timestamp
   */
  getWeekEnd() {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? 0 : 7);
    const weekEnd = new Date(today.setDate(diff));
    weekEnd.setHours(23, 59, 59, 999);
    return weekEnd.getTime();
  }

  /**
   * Get month start timestamp
   * @returns {number} Timestamp
   */
  getMonthStart() {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1).getTime();
  }

  /**
   * Get month end timestamp
   * @returns {number} Timestamp
   */
  getMonthEnd() {
    const today = new Date();
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    lastDay.setHours(23, 59, 59, 999);
    return lastDay.getTime();
  }

  /**
   * Check if should stop trading (daily loss exceeded)
   * @param {Object} account - Account object
   * @param {number} maxDailyLoss - Max daily loss
   * @returns {boolean}
   */
  shouldStopTrading(account, maxDailyLoss) {
    return account.profitLossTracking.daily.loss >= maxDailyLoss;
  }

  /**
   * Get trading time remaining for the day
   * @returns {Object} Time info
   */
  getTradingTimeRemaining() {
    const now = new Date();
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const minutesRemaining = Math.floor((end - now) / (1000 * 60));
    const hoursRemaining = Math.floor(minutesRemaining / 60);

    return {
      now: now.toISOString(),
      endOfDay: end.toISOString(),
      minutesRemaining: minutesRemaining,
      hoursRemaining: hoursRemaining,
      tradingActive: hoursRemaining > 0
    };
  }
}

module.exports = ProfitLossManager;
