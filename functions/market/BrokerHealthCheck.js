/**
 * BrokerHealthCheck.js
 * Monitors broker/API connection health and handles reconnection
 */

class BrokerHealthCheck {
  
  constructor() {
    this.brokers = new Map();
    this.connectionStatus = new Map();
    this.healthMetrics = new Map();
    this.reconnectAttempts = new Map();
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = 5000; // 5 seconds
  }

  /**
   * Register a broker/API connection
   * @param {string} brokerId - Broker identifier
   * @param {Object} brokerConfig - Configuration
   */
  registerBroker(brokerId, brokerConfig = {}) {
    this.brokers.set(brokerId, {
      ...brokerConfig,
      id: brokerId,
      registeredAt: Date.now()
    });

    this.connectionStatus.set(brokerId, {
      isConnected: false,
      lastChecked: Date.now(),
      lastConnected: null,
      failureCount: 0
    });

    this.healthMetrics.set(brokerId, {
      uptime: 0,
      latency: 0,
      requestsPerSecond: 0,
      errorRate: 0,
      lastUpdate: Date.now()
    });

    this.reconnectAttempts.set(brokerId, 0);
  }

  /**
   * Check broker connection health
   * @param {string} brokerId - Broker ID
   * @param {Function} connectionTest - Test function that returns Promise<boolean>
   * @returns {Object} Health check result
   */
  async checkBrokerHealth(brokerId, connectionTest) {
    if (!this.brokers.has(brokerId)) {
      return { error: "Broker not registered" };
    }

    const startTime = Date.now();
    let isHealthy = false;

    try {
      isHealthy = await Promise.race([
        connectionTest(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Timeout")), 5000)
        )
      ]);
    } catch (error) {
      isHealthy = false;
    }

    const latency = Date.now() - startTime;
    const status = this.connectionStatus.get(brokerId);

    status.lastChecked = Date.now();
    if (isHealthy) {
      status.isConnected = true;
      status.lastConnected = Date.now();
      status.failureCount = 0;
      this.reconnectAttempts.set(brokerId, 0);
    } else {
      status.failureCount += 1;
    }

    // Update metrics
    const metrics = this.healthMetrics.get(brokerId);
    metrics.latency = latency;
    metrics.lastUpdate = Date.now();

    return {
      brokerId: brokerId,
      isHealthy: isHealthy,
      latency: latency,
      failureCount: status.failureCount,
      isConnected: status.isConnected
    };
  }

  /**
   * Handle broker disconnection and attempt reconnection
   * @param {string} brokerId - Broker ID
   * @param {Function} reconnectFunction - Async function to reconnect
   * @returns {Object} Reconnection result
   */
  async handleDisconnection(brokerId, reconnectFunction) {
    if (!this.brokers.has(brokerId)) {
      return { error: "Broker not registered" };
    }

    const attempts = this.reconnectAttempts.get(brokerId) || 0;
    const status = this.connectionStatus.get(brokerId);

    // Check if max reconnection attempts exceeded
    if (attempts >= this.maxReconnectAttempts) {
      return {
        success: false,
        brokerId: brokerId,
        reason: "MAX_RECONNECT_ATTEMPTS_EXCEEDED",
        attempts: attempts,
        action: "MANUAL_INTERVENTION_REQUIRED"
      };
    }

    try {
      // Exponential backoff: 5s, 10s, 20s, 40s, 80s
      const backoffTime = this.reconnectInterval * Math.pow(2, attempts);
      await this.delay(backoffTime);

      const reconnected = await reconnectFunction();

      if (reconnected) {
        status.isConnected = true;
        status.lastConnected = Date.now();
        status.failureCount = 0;
        this.reconnectAttempts.set(brokerId, 0);

        return {
          success: true,
          brokerId: brokerId,
          reconnectedAt: new Date().toISOString(),
          attemptNumber: attempts + 1
        };
      }

      // Increment attempts if reconnect failed
      this.reconnectAttempts.set(brokerId, attempts + 1);

      return {
        success: false,
        brokerId: brokerId,
        reason: "RECONNECTION_FAILED",
        attemptNumber: attempts + 1,
        nextRetryIn: this.reconnectInterval * Math.pow(2, attempts + 1) / 1000 + "s"
      };
    } catch (error) {
      this.reconnectAttempts.set(brokerId, attempts + 1);

      return {
        success: false,
        brokerId: brokerId,
        error: error.message,
        attemptNumber: attempts + 1
      };
    }
  }

  /**
   * Get overall system health
   * @returns {Object} System health status
   */
  getSystemHealth() {
    let totalBrokers = this.brokers.size;
    let connectedBrokers = 0;
    let averageLatency = 0;
    let totalLatency = 0;

    for (const [brokerId, _] of this.brokers) {
      const status = this.connectionStatus.get(brokerId);
      const metrics = this.healthMetrics.get(brokerId);

      if (status.isConnected) {
        connectedBrokers++;
      }
      totalLatency += metrics.latency || 0;
    }

    averageLatency = totalBrokers > 0 ? totalLatency / totalBrokers : 0;

    const systemStatus = connectedBrokers === totalBrokers ? "HEALTHY" :
                        connectedBrokers > 0 ? "DEGRADED" :
                        "DOWN";

    return {
      systemStatus: systemStatus,
      totalBrokers: totalBrokers,
      connectedBrokers: connectedBrokers,
      disconnectedBrokers: totalBrokers - connectedBrokers,
      connectionRate: ((connectedBrokers / totalBrokers) * 100).toFixed(2) + "%",
      averageLatency: Math.round(averageLatency) + "ms",
      brokers: this.getBrokerStatuses()
    };
  }

  /**
   * Get status of all brokers
   * @returns {Array} Broker statuses
   */
  getBrokerStatuses() {
    const statuses = [];

    for (const [brokerId, _] of this.brokers) {
      const status = this.connectionStatus.get(brokerId);
      const metrics = this.healthMetrics.get(brokerId);

      statuses.push({
        brokerId: brokerId,
        isConnected: status.isConnected,
        lastConnected: status.lastConnected,
        failureCount: status.failureCount,
        latency: metrics.latency + "ms",
        lastChecked: new Date(status.lastChecked).toISOString()
      });
    }

    return statuses;
  }

  /**
   * Get specific broker health
   * @param {string} brokerId - Broker ID
   * @returns {Object} Broker health
   */
  getBrokerHealth(brokerId) {
    if (!this.brokers.has(brokerId)) {
      return { error: "Broker not found" };
    }

    const status = this.connectionStatus.get(brokerId);
    const metrics = this.healthMetrics.get(brokerId);
    const config = this.brokers.get(brokerId);

    return {
      brokerId: brokerId,
      name: config.name || brokerId,
      isConnected: status.isConnected,
      lastConnected: new Date(status.lastConnected).toISOString(),
      failureCount: status.failureCount,
      latency: metrics.latency + "ms",
      uptime: metrics.uptime,
      errorRate: (metrics.errorRate * 100).toFixed(2) + "%",
      lastChecked: new Date(status.lastChecked).toISOString()
    };
  }

  /**
   * Simulate delay for exponential backoff
   * @param {number} ms - Milliseconds
   * @returns {Promise}
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Reset broker connection state
   * @param {string} brokerId - Broker ID
   */
  resetBroker(brokerId) {
    if (this.brokers.has(brokerId)) {
      this.reconnectAttempts.set(brokerId, 0);
      const status = this.connectionStatus.get(brokerId);
      status.failureCount = 0;
      console.log(`Broker ${brokerId} reset`);
    }
  }

  /**
   * Reset all brokers
   */
  resetAllBrokers() {
    for (const [brokerId, _] of this.brokers) {
      this.resetBroker(brokerId);
    }
  }

  /**
   * Check internet connectivity
   * @returns {Promise<boolean>}
   */
  async checkInternetConnectivity() {
    try {
      const response = await fetch("https://www.google.com", {
        method: "HEAD",
        mode: "no-cors"
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get network diagnostics
   * @returns {Promise<Object>}
   */
  async getNetworkDiagnostics() {
    const internetConnected = await this.checkInternetConnectivity();
    const systemHealth = this.getSystemHealth();

    return {
      internetConnected: internetConnected,
      systemHealth: systemHealth,
      diagnosticsTime: new Date().toISOString()
    };
  }
}

module.exports = BrokerHealthCheck;
