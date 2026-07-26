/**
 * LiveDataEngine.js
 * Orchestrates live data fetching based on market timing and broker health
 */

const MarketTiming = require("./MarketTiming");
const BrokerHealthCheck = require("./BrokerHealthCheck");

class LiveDataEngine {
  
  constructor() {
    this.isRunning = false;
    this.brokerHealthCheck = new BrokerHealthCheck();
    this.dataFetchInterval = null;
    this.healthCheckInterval = null;
    this.updateCallbacks = [];
    this.errorCallbacks = [];
    this.lastFetchTime = null;
    this.fetchStats = {
      totalFetches: 0,
      successfulFetches: 0,
      failedFetches: 0,
      averageLatency: 0
    };
  }

  /**
   * Start the live data engine
   * @param {Function} dataFetcher - Async function to fetch market data
   * @param {Object} options - Configuration options
   */
  async start(dataFetcher, options = {}) {
    const {
      fetchInterval = 1000, // 1 second
      healthCheckInterval = 30000, // 30 seconds
      brokerConfigs = []
    } = options;

    brokerConfigs.forEach((config) => {
      this.brokerHealthCheck.registerBroker(config.id, config);
    });

    console.log("[LiveDataEngine] Starting...");

    const marketStatus = await MarketTiming.getMarketStatusAsync();
    console.log(`[LiveDataEngine] Market Status: ${marketStatus.phase}`);

    if (!marketStatus.isOpen) {
      console.log(`[LiveDataEngine] Market is ${marketStatus.reason}. Waiting for market open...`);
      this.scheduleMarketOpen(dataFetcher, options);
      return;
    }

    this.isRunning = true;

    this.dataFetchInterval = setInterval(async () => {
      const shouldFetch = await this.shouldFetchData();
      if (shouldFetch) {
        try {
          await this.fetchAndProcess(dataFetcher);
        } catch (error) {
          this.handleError(error);
        }
      }
    }, fetchInterval);

    this.healthCheckInterval = setInterval(async () => {
      await this.performHealthCheck();
    }, healthCheckInterval);

    console.log("[LiveDataEngine] Started successfully");
  }

  /**
   * Stop the live data engine
   */
  stop() {
    if (this.dataFetchInterval) clearInterval(this.dataFetchInterval);
    if (this.healthCheckInterval) clearInterval(this.healthCheckInterval);
    
    this.isRunning = false;
    console.log("[LiveDataEngine] Stopped");
  }

  /**
   * Schedule restart when market opens
   * @param {Function} dataFetcher - Data fetcher function
   * @param {Object} options - Options
   */
  scheduleMarketOpen(dataFetcher, options) {
    const now = new Date();
    const nextOpen = MarketTiming.getNextMarketOpenTime(now);
    const timeUntilOpen = nextOpen.getTime() - now.getTime();

    console.log(`[LiveDataEngine] Market will open at ${nextOpen.toISOString()}`);
    console.log(`[LiveDataEngine] Waiting ${Math.round(timeUntilOpen / 1000)}s...`);

    setTimeout(() => {
      this.start(dataFetcher, options);
    }, timeUntilOpen + 1000); // Add 1 second buffer
  }

  /**
   * Check if should fetch data
   * @returns {boolean}
   */
  async shouldFetchData() {
    const marketStatus = await MarketTiming.getMarketStatusAsync();
    if (!marketStatus.isOpen || marketStatus.reason === "HOLIDAY" || marketStatus.reason === "WEEKEND") {
      return false;
    }

    const systemHealth = this.brokerHealthCheck.getSystemHealth();
    if (systemHealth.connectedBrokers === 0) {
      return false;
    }

    return true;
  }

  /**
   * Fetch and process market data
   * @param {Function} dataFetcher - Async function to fetch data
   */
  async fetchAndProcess(dataFetcher) {
    const startTime = Date.now();

    try {
      // Fetch data
      const data = await dataFetcher();

      const latency = Date.now() - startTime;
      this.lastFetchTime = Date.now();

      // Update stats
      this.fetchStats.totalFetches++;
      this.fetchStats.successfulFetches++;
      this.updateLatencyAverage(latency);

      // Call update callbacks
      this.updateCallbacks.forEach(callback => {
        callback({
          data: data,
          timestamp: Date.now(),
          latency: latency,
          marketPhase: MarketTiming.getMarketPhase()
        });
      });

      const marketStatus = await MarketTiming.getMarketStatusAsync();
      if (!marketStatus.isOpen || marketStatus.reason === "HOLIDAY" || marketStatus.reason === "WEEKEND") {
        console.log("[LiveDataEngine] Market closed. Stopping live data engine.");
        this.stop();
        this.scheduleMarketOpen(dataFetcher, {});
      }
    } catch (error) {
      this.fetchStats.failedFetches++;
      this.handleError(error);
    }
  }

  /**
   * Perform broker health check
   */
  async performHealthCheck() {
    const systemHealth = this.brokerHealthCheck.getSystemHealth();

    console.log(`[HealthCheck] System: ${systemHealth.systemStatus}, Connected: ${systemHealth.connectedBrokers}/${systemHealth.totalBrokers}`);

    // If all brokers down, try to reconnect
    if (systemHealth.connectedBrokers === 0) {
      console.log("[HealthCheck] All brokers down! Attempting reconnection...");
      // Implement reconnection logic
    }
  }

  /**
   * Register callback for data updates
   * @param {Function} callback - Callback function
   */
  onDataUpdate(callback) {
    this.updateCallbacks.push(callback);
  }

  /**
   * Register callback for errors
   * @param {Function} callback - Callback function
   */
  onError(callback) {
    this.errorCallbacks.push(callback);
  }

  /**
   * Handle errors
   * @param {Error} error - Error object
   */
  handleError(error) {
    console.error("[LiveDataEngine] Error:", error.message);

    this.errorCallbacks.forEach(callback => {
      callback({
        error: error.message,
        timestamp: Date.now(),
        marketPhase: MarketTiming.getMarketPhase()
      });
    });
  }

  /**
   * Update average latency
   * @param {number} latency - Latency in ms
   */
  updateLatencyAverage(latency) {
    const stats = this.fetchStats;
    const previousAvg = stats.averageLatency;
    stats.averageLatency = (
      (previousAvg * (stats.successfulFetches - 1) + latency) / 
      stats.successfulFetches
    );
  }

  /**
   * Get engine status
   * @returns {Object}
   */
  getStatus() {
    const marketStatus = MarketTiming.getMarketStatus();
    const brokerHealth = this.brokerHealthCheck.getSystemHealth();

    return {
      isRunning: this.isRunning,
      marketStatus: marketStatus,
      brokerHealth: brokerHealth,
      fetchStats: this.fetchStats,
      lastFetchTime: this.lastFetchTime ? new Date(this.lastFetchTime).toISOString() : null,
      statusTime: new Date().toISOString()
    };
  }

  /**
   * Get detailed report
   * @returns {Object}
   */
  getReport() {
    const status = this.getStatus();
    const successRate = status.fetchStats.totalFetches > 0
      ? ((status.fetchStats.successfulFetches / status.fetchStats.totalFetches) * 100).toFixed(2)
      : 0;

    return {
      ...status,
      successRate: successRate + "%",
      report: {
        totalOperationalTime: this.getTotalUptime(),
        nextMarketOpen: MarketTiming.getNextMarketOpenTime(),
        recommendedAction: this.getRecommendedAction()
      }
    };
  }

  /**
   * Get total uptime
   * @returns {string}
   */
  getTotalUptime() {
    if (this.fetchStats.totalFetches === 0) return "0s";

    const avgInterval = 1000; // assuming 1 second intervals
    const totalTime = this.fetchStats.totalFetches * avgInterval;
    const minutes = Math.floor(totalTime / 60000);
    const seconds = Math.floor((totalTime % 60000) / 1000);

    return `${minutes}m ${seconds}s`;
  }

  /**
   * Get recommended action
   * @returns {string}
   */
  getRecommendedAction() {
    if (!this.isRunning) {
      return "Engine not running. Will auto-start at market open.";
    }

    const brokerHealth = this.brokerHealthCheck.getSystemHealth();
    
    if (brokerHealth.connectedBrokers === 0) {
      return "CRITICAL: No broker connections. Manual intervention required.";
    }

    if (brokerHealth.systemStatus === "DEGRADED") {
      return "WARNING: Some brokers disconnected. Monitoring.";
    }

    if (this.fetchStats.averageLatency > 2000) {
      return "WARNING: High latency detected. Check network conditions.";
    }

    return "System operating normally.";
  }

  /**
   * Force stop at market close
   */
  stopAtMarketClose() {
    const minutesToClose = MarketTiming.getMinutesUntilClose();

    if (minutesToClose === null) {
      this.stop();
      return;
    }

    console.log(`[LiveDataEngine] Stopping in ${minutesToClose} minutes at market close...`);

    setTimeout(() => {
      console.log("[LiveDataEngine] Market closed. Stopping engine.");
      this.stop();
    }, minutesToClose * 60 * 1000);
  }
}

module.exports = LiveDataEngine;
