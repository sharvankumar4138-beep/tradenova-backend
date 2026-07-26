/**
 * BROKER_CONFIGURATION.md
 * Setup and integrate different brokers with market timing
 */

# Broker Integration Guide

## 📌 Supported Brokers

### 1. Zerodha (Recommended)
- **API**: Kite API
- **Latency**: ~50-100ms
- **Best For**: High-frequency trading signals
- **Cost**: ₹0 per order (commission-free)

**Setup**:
```javascript
const brokerHealth = new BrokerHealthCheck();

brokerHealth.registerBroker("zerodha", {
  id: "zerodha",
  name: "Zerodha",
  apiEndpoint: "https://api.zerodha.com",
  apiKey: process.env.ZERODHA_API_KEY,
  apiSecret: process.env.ZERODHA_API_SECRET,
  timeout: 5000,
  retryAttempts: 3
});
```

### 2. Angel One
- **API**: Smart API
- **Latency**: ~80-120ms
- **Best For**: Order execution
- **Cost**: ₹0-20 per order

**Setup**:
```javascript
brokerHealth.registerBroker("angelone", {
  id: "angelone",
  name: "Angel One",
  apiEndpoint: "https://api.angelbroking.com",
  apiKey: process.env.ANGELONE_API_KEY,
  clientCode: process.env.ANGELONE_CLIENT_CODE,
  timeout: 5000,
  retryAttempts: 3
});
```

### 3. Upstox
- **API**: Upstox API v2
- **Latency**: ~60-100ms
- **Best For**: NSE options trading
- **Cost**: ₹0-10 per order

**Setup**:
```javascript
brokerHealth.registerBroker("upstox", {
  id: "upstox",
  name: "Upstox",
  apiEndpoint: "https://api.upstox.com",
  apiKey: process.env.UPSTOX_API_KEY,
  clientId: process.env.UPSTOX_CLIENT_ID,
  timeout: 5000,
  retryAttempts: 3
});
```

---

## 🔌 Connection Test Function

```javascript
// functions/market/BrokerConnectionTest.js
const axios = require("axios");

async function testZerodhaConnection(config) {
  try {
    const response = await axios.get(
      `${config.apiEndpoint}/instruments`,
      {
        headers: {
          "X-Kite-Version": "3",
          "Authorization": `Bearer ${config.apiKey}`
        },
        timeout: config.timeout || 5000
      }
    );
    
    return response.status === 200;
  } catch (error) {
    console.error("Zerodha connection test failed:", error.message);
    return false;
  }
}

async function testAngelOneConnection(config) {
  try {
    const response = await axios.post(
      `${config.apiEndpoint}/market/quote`,
      {
        mode: "ltp",
        exchangeTokens: {
          NSE: ["3861249"]
        }
      },
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${config.apiKey}`
        },
        timeout: config.timeout || 5000
      }
    );
    
    return response.status === 200;
  } catch (error) {
    console.error("Angel One connection test failed:", error.message);
    return false;
  }
}

async function testUpstoxConnection(config) {
  try {
    const response = await axios.get(
      `${config.apiEndpoint}/market-quote/quotes/`,
      {
        params: {
          instrument_key: "NSE_INDEX|Nifty 50"
        },
        headers: {
          "Authorization": `Bearer ${config.apiKey}`
        },
        timeout: config.timeout || 5000
      }
    );
    
    return response.status === 200;
  } catch (error) {
    console.error("Upstox connection test failed:", error.message);
    return false;
  }
}

module.exports = {
  testZerodhaConnection,
  testAngelOneConnection,
  testUpstoxConnection
};
```

---

## 🚀 Broker Health Integration

### Initialization
```javascript
// In your main server file
const BrokerHealthCheck = require("./functions/market/BrokerHealthCheck");
const { 
  testZerodhaConnection,
  testAngelOneConnection 
} = require("./functions/market/BrokerConnectionTest");

const brokerHealth = new BrokerHealthCheck();

async function initializeBrokers() {
  // Register Zerodha
  brokerHealth.registerBroker("zerodha", {
    name: "Zerodha",
    apiEndpoint: "https://api.zerodha.com",
    apiKey: process.env.ZERODHA_API_KEY,
    timeout: 5000
  });

  // Register Angel One
  brokerHealth.registerBroker("angelone", {
    name: "Angel One",
    apiEndpoint: "https://api.angelbroking.com",
    apiKey: process.env.ANGELONE_API_KEY,
    timeout: 5000
  });

  // Test connections
  const zerodhaOk = await brokerHealth.checkBrokerHealth(
    "zerodha",
    () => testZerodhaConnection(brokerHealth.getBrokerConfig("zerodha"))
  );

  const angeloneOk = await brokerHealth.checkBrokerHealth(
    "angelone",
    () => testAngelOneConnection(brokerHealth.getBrokerConfig("angelone"))
  );

  console.log(`✅ Zerodha: ${zerodhaOk.isHealthy ? "Connected" : "Failed"}`);
  console.log(`✅ Angel One: ${angeloneOk.isHealthy ? "Connected" : "Failed"}`);

  return brokerHealth;
}

// Start broker health monitoring
setInterval(async () => {
  const health = brokerHealth.getSystemHealth();
  console.log(`System Health: ${health.systemStatus}`);
  console.log(`Connected Brokers: ${health.connectedBrokers}/${health.totalBrokers}`);
}, 30000);
```

---

## 🔄 Automatic Reconnection

When a broker disconnects, the system automatically reconnects using exponential backoff:

```javascript
// Attempt 1: Wait 5 seconds
// Attempt 2: Wait 10 seconds
// Attempt 3: Wait 20 seconds
// Attempt 4: Wait 40 seconds
// Attempt 5: Wait 80 seconds
// If all fail: Send manual intervention alert
```

### Example Flow
```
14:30:00 - Connection lost to Zerodha
14:30:05 - Attempt 1: Reconnect... ✅ SUCCESS
System resumes normal operation

OR

14:30:00 - Connection lost to Zerodha
14:30:05 - Attempt 1: Reconnect... ❌ FAIL
14:30:15 - Attempt 2: Reconnect... ❌ FAIL
14:30:35 - Attempt 3: Reconnect... ❌ FAIL
14:31:15 - Attempt 4: Reconnect... ❌ FAIL
14:32:35 - Attempt 5: Reconnect... ❌ FAIL
14:32:35 - ⚠️ ALERT: Manual intervention needed
```

---

## 📊 Market Data Fetching

### During Live Market (09:15-15:30)
```javascript
// Fetched every 1 second for live signals
const marketData = await fetchFromBroker("NSE:NIFTY50", {
  symbols: ["NSE:NIFTY50", "NSE:BANKNIFTY", "NSE:FINNIFTY"],
  interval: 1, // 1 second
  fields: ["ltp", "volume", "bid", "ask", "high", "low"]
});
```

### During Pre-Open (09:00-09:15)
```javascript
// Fetched once for preparation
const prevClose = await getPreviousData();
const openingData = await fetchOpeningData();
```

### During Post-Market (15:30-16:00)
```javascript
// Fetched once for closing analysis
const closingData = await fetchClosingData();
const dailyStats = calculateDailyStatistics(closingData);
```

### During Market Closed
```javascript
// No live fetching
// Only background processes run
```

---

## 🛡️ Error Handling

### Connection Failures
```javascript
engine.onError((error) => {
  if (error.type === "BROKER_DISCONNECTED") {
    console.log(`Broker ${error.brokerId} disconnected`);
    // Auto-reconnect is triggered automatically
    // Send notification to user
  }
  
  if (error.type === "NETWORK_ERROR") {
    console.log("Network error detected");
    // Check internet connectivity
    // Wait for network recovery
  }

  if (error.type === "API_TIMEOUT") {
    console.log("API timeout");
    // Increase timeout
    // Switch to backup broker
  }
});
```

---

## 📈 Monitoring Dashboard

Create a monitoring dashboard with:

```
Dashboard Metrics:
├── Broker Status
│   ├── Zerodha: 🟢 Connected (45ms)
│   ├── Angel One: 🟢 Connected (62ms)
│   └── Upstox: 🔴 Disconnected (reconnecting...)
├── Market Status
│   ├── Phase: LIVE (09:15-15:30)
│   ├── Time to Close: 15 minutes
│   └── Next Open: 2024-07-29 09:15
├── Data Fetching
│   ├── Total Fetches: 1,245
│   ├── Success Rate: 98.5%
│   └── Avg Latency: 52ms
└── System Health
    ├── CPU Usage: 12%
    ├── Memory Usage: 245MB
    └── Database: 🟢 Healthy
```

---

## ✅ Configuration Checklist

- [ ] Set environment variables for all brokers
- [ ] Test each broker connection
- [ ] Configure health check intervals
- [ ] Set up error notifications
- [ ] Test auto-reconnection flow
- [ ] Monitor broker latencies
- [ ] Set up backup broker if primary fails
- [ ] Configure retry attempts
- [ ] Set up monitoring dashboard
- [ ] Document broker-specific quirks

---

**Status**: ✅ Ready for Production
**Last Updated**: 26-07-2024
