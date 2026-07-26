/**
 * NotificationManager.js
 * Manages notifications for signals and trades
 */

class NotificationManager {
  
  /**
   * Create signal notification
   * @param {Object} signal - AI signal
   * @returns {Object} Notification object
   */
  createSignalNotification(signal) {
    const title = signal.signal === "WAIT" 
      ? "⏳ Wait Signal"
      : signal.signal === "CALL BUY"
      ? "📈 CALL Signal"
      : "📉 PUT Signal";

    const body = `Score: ${signal.aiScore}% | Confidence: ${signal.confidence} | ${signal.symbol} ${signal.timeframe}`;

    const color = signal.color || "#FFD700";

    return {
      notificationId: this.generateNotificationId(),
      type: "SIGNAL",
      title: title,
      body: body,
      signal: signal,
      color: color,
      priority: this.getSignalPriority(signal),
      createdAt: Date.now(),
      read: false
    };
  }

  /**
   * Create trade opened notification
   * @param {Object} trade - Trade object
   * @returns {Object} Notification
   */
  createTradeOpenedNotification(trade) {
    const title = `🎯 Trade Opened - ${trade.type}`;
    const body = `Entry: ₹${trade.entry} | SL: ₹${trade.stopLoss} | Target: ₹${trade.target}`;

    return {
      notificationId: this.generateNotificationId(),
      type: "TRADE_OPENED",
      title: title,
      body: body,
      trade: trade,
      color: trade.type === "CALL" ? "#00FF00" : "#FF0000",
      priority: "HIGH",
      createdAt: Date.now(),
      read: false
    };
  }

  /**
   * Create trade closed notification
   * @param {Object} trade - Closed trade
   * @returns {Object} Notification
   */
  createTradeClosedNotification(trade) {
    const isWin = trade.result === "WIN";
    const title = isWin 
      ? `🎉 Trade Won - ₹${trade.profit}`
      : `❌ Trade Lost - ₹${trade.loss}`;

    const body = `${trade.closeReason} | P&L: ${trade.profitLossPercent}%`;

    return {
      notificationId: this.generateNotificationId(),
      type: "TRADE_CLOSED",
      title: title,
      body: body,
      trade: trade,
      color: isWin ? "#00FF00" : "#FF0000",
      priority: "HIGH",
      createdAt: Date.now(),
      read: false,
      actions: [
        { label: "View Details", action: "VIEW_TRADE", tradeId: trade.tradeId }
      ]
    };
  }

  /**
   * Create daily statistics notification
   * @param {Object} stats - Daily stats
   * @returns {Object} Notification
   */
  createDailyStatsNotification(stats) {
    const title = "📊 Daily Trading Summary";
    const body = `Trades: ${stats.totalTrades} | Wins: ${stats.wins} | P&L: ₹${stats.netProfit}`;

    return {
      notificationId: this.generateNotificationId(),
      type: "DAILY_STATS",
      title: title,
      body: body,
      stats: stats,
      color: stats.netProfit >= 0 ? "#00FF00" : "#FF0000",
      priority: "MEDIUM",
      createdAt: Date.now(),
      read: false
    };
  }

  /**
   * Create risk warning notification
   * @param {string} warning - Warning message
   * @returns {Object} Notification
   */
  createRiskWarningNotification(warning) {
    return {
      notificationId: this.generateNotificationId(),
      type: "RISK_WARNING",
      title: "⚠️ Risk Warning",
      body: warning,
      color: "#FFA500",
      priority: "CRITICAL",
      createdAt: Date.now(),
      read: false,
      actions: [
        { label: "Review Account", action: "OPEN_ACCOUNT" }
      ]
    };
  }

  /**
   * Create profit target notification
   * @param {number} profit - Current profit
   * @param {number} target - Profit target
   * @returns {Object} Notification
   */
  createProfitTargetNotification(profit, target) {
    const percentage = ((profit / target) * 100).toFixed(0);
    const title = `🎯 Profit Target ${percentage}%`;
    const body = `Current: ₹${profit} | Target: ₹${target}`;

    return {
      notificationId: this.generateNotificationId(),
      type: "PROFIT_TARGET",
      title: title,
      body: body,
      color: "#FFD700",
      priority: "MEDIUM",
      createdAt: Date.now(),
      read: false
    };
  }

  /**
   * Create daily loss warning notification
   * @param {number} loss - Current loss
   * @param {number} maxLoss - Loss limit
   * @returns {Object} Notification
   */
  createDailyLossWarningNotification(loss, maxLoss) {
    const percentage = ((loss / maxLoss) * 100).toFixed(0);
    const title = `⛔ Daily Loss Warning ${percentage}%`;
    const body = `Current Loss: ₹${loss} | Max Limit: ₹${maxLoss}`;

    return {
      notificationId: this.generateNotificationId(),
      type: "DAILY_LOSS_WARNING",
      title: title,
      body: body,
      color: "#FF0000",
      priority: "CRITICAL",
      createdAt: Date.now(),
      read: false,
      actions: [
        { label: "Stop Trading", action: "PAUSE_TRADING" }
      ]
    };
  }

  /**
   * Get signal priority based on confidence and score
   * @param {Object} signal - Signal object
   * @returns {string} Priority level
   */
  getSignalPriority(signal) {
    if (signal.signal === "WAIT") return "LOW";
    if (signal.confidence === "HIGH" && signal.aiScore >= 90) return "CRITICAL";
    if (signal.confidence === "HIGH") return "HIGH";
    if (signal.confidence === "MEDIUM") return "MEDIUM";
    return "LOW";
  }

  /**
   * Generate unique notification ID
   * @returns {string} ID
   */
  generateNotificationId() {
    return `NOTIF_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Group notifications by type
   * @param {Array} notifications - Array of notifications
   * @returns {Object} Grouped notifications
   */
  groupByType(notifications) {
    const grouped = {};

    notifications.forEach(notif => {
      if (!grouped[notif.type]) {
        grouped[notif.type] = [];
      }
      grouped[notif.type].push(notif);
    });

    return grouped;
  }

  /**
   * Get unread notifications count
   * @param {Array} notifications - Array of notifications
   * @returns {Object} Count by type
   */
  getUnreadCount(notifications) {
    const unread = notifications.filter(n => !n.read);
    const grouped = this.groupByType(unread);

    return {
      total: unread.length,
      byType: grouped
    };
  }

  /**
   * Mark notification as read
   * @param {Object} notification - Notification object
   * @returns {Object} Updated notification
   */
  markAsRead(notification) {
    return {
      ...notification,
      read: true,
      readAt: Date.now()
    };
  }

  /**
   * Get priority badge
   * @param {string} priority - Priority level
   * @returns {string} Badge emoji
   */
  getPriorityBadge(priority) {
    const badges = {
      CRITICAL: "🔴",
      HIGH: "🟠",
      MEDIUM: "🟡",
      LOW: "🟢"
    };
    return badges[priority] || "⚪";
  }
}

module.exports = NotificationManager;
