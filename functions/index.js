/**
 * index.js - Firebase Cloud Functions
 * Entry point for all backend APIs
 */

const functions = require("firebase-functions");
const admin = require("firebase-admin");
const cors = require("cors");

// Initialize Firebase Admin
admin.initializeApp();

// CORS configuration
const corsHandler = cors({ origin: true });

// Import AI Engines
const { generateSignal, generateSignalWithLevels } = require("./ai/SignalEngine");
const IndicatorResult = require("./ai/IndicatorResult");
const ScoreEngine = require("./ai/ScoreEngine");
const DecisionEngine = require("./ai/DecisionEngine");

// Import Paper Trading Engines
const SignalValidator = require("./paperTrading/SignalValidator");
const RiskManager = require("./paperTrading/RiskManager");
const TradeSimulator = require("./paperTrading/TradeSimulator");
const TradeHistory = require("./paperTrading/TradeHistory");
const ProfitLossManager = require("./paperTrading/ProfitLossManager");
const NotificationManager = require("./paperTrading/NotificationManager");

// Import Market Timing & Live Data Engines
const MarketTiming = require("./market/MarketTiming");
const BrokerHealthCheck = require("./market/BrokerHealthCheck");
const LiveDataEngine = require("./market/LiveDataEngine");

const db = admin.firestore();

// =====================
// PART 7: AI SCORE ENGINE
// =====================

/**
 * Generate AI Signal from indicators
 * POST: /generateAISignal
 * Only works during market hours (09:15-15:30, Mon-Fri)
 */
exports.generateAISignal = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const marketStatus = await MarketTiming.getMarketStatusAsync();

      if (!marketStatus.isOpen) {
        return res.status(503).json({
          error: "Market is not open",
          reason: marketStatus.reason,
          phase: marketStatus.phase,
          holidayName: marketStatus.holidayName || null,
          nextOpenTime: marketStatus.nextOpenTime,
          message: marketStatus.reason === "HOLIDAY"
            ? `Market is closed for ${marketStatus.holidayName || "holiday"}`
            : `Market will open at ${marketStatus.nextOpenTime}`
        });
      }

      // Check broker health
      const brokerHealthCheck = new BrokerHealthCheck();
      const systemHealth = brokerHealthCheck.getSystemHealth();
      
      if (systemHealth.connectedBrokers === 0) {
        return res.status(503).json({
          error: "Broker connection unavailable",
          systemHealth: systemHealth
        });
      }

      const indicators = req.body;

      // Validate request
      if (!indicators || Object.keys(indicators).length === 0) {
        return res.status(400).json({ error: "No indicators provided" });
      }

      // Create indicator result object
      const indicatorResult = new IndicatorResult();
      Object.assign(indicatorResult, indicators);

      // Generate signal
      const signal = generateSignal(indicatorResult);

      // Save to Firestore for analytics
      await db.collection("signals").doc().set({
        ...signal,
        timestamp: admin.firestore.FieldValue.serverTimestamp()
      });

      res.json(signal);
    } catch (error) {
      console.error("Error generating AI signal:", error);
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Generate Signal with Trade Levels
 * POST: /generateSignalWithLevels
 */
exports.generateSignalWithLevels = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const marketStatus = await MarketTiming.getMarketStatusAsync();
      if (!marketStatus.isOpen) {
        return res.status(503).json({
          error: "Market is not open",
          reason: marketStatus.reason,
          phase: marketStatus.phase,
          holidayName: marketStatus.holidayName || null,
          nextOpenTime: marketStatus.nextOpenTime
        });
      }

      const { indicators, priceInfo } = req.body;

      if (!indicators || !priceInfo) {
        return res.status(400).json({ error: "Missing indicators or priceInfo" });
      }

      const indicatorResult = new IndicatorResult();
      Object.assign(indicatorResult, indicators);

      const signal = generateSignalWithLevels(indicatorResult, priceInfo);

      // Save to Firestore
      await db.collection("signalsWithLevels").doc().set({
        ...signal,
        timestamp: admin.firestore.FieldValue.serverTimestamp()
      });

      res.json(signal);
    } catch (error) {
      console.error("Error:", error);
      res.status(500).json({ error: error.message });
    }
  });
});

// =====================
// PART 8: PAPER TRADING
// =====================

/**
 * Validate Signal for Trading
 * POST: /validateSignal
 */
exports.validateSignal = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { signal, options } = req.body;

      const validator = new SignalValidator();
      const result = validator.validate(signal, options);

      res.json(result);
    } catch (error) {
      console.error("Error:", error);
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Check Risk and Trading Eligibility
 * POST: /checkRisk
 */
exports.checkRisk = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { userId } = req.body;

      // Get account from Firestore
      const accountDoc = await db.collection("accounts").doc(userId).get();
      if (!accountDoc.exists) {
        return res.status(404).json({ error: "Account not found" });
      }

      const account = accountDoc.data();
      const riskManager = new RiskManager();
      const riskResult = riskManager.canTrade(account);

      // Get recommendations
      const recommendations = riskManager.getRiskRecommendations(account);

      res.json({
        ...riskResult,
        recommendations: recommendations,
        accountHealth: {
          drawdownPercent: (
            ((account.initialBalance - account.currentBalance) / account.initialBalance) * 100
          ).toFixed(2),
          riskLevel: riskManager.assessRiskLevel(account)
        }
      });
    } catch (error) {
      console.error("Error:", error);
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Execute Paper Trade
 * POST: /executePaperTrade
 */
exports.executePaperTrade = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { userId, signal, tradeParams } = req.body;

      // Validate signal
      const validator = new SignalValidator();
      const validation = validator.validate(signal);
      if (!validation.isValid) {
        return res.status(400).json({ error: "Signal validation failed", details: validation.errors });
      }

      // Simulate trade
      const simulator = new TradeSimulator();
      const trade = simulator.simulate(signal, tradeParams);

      // Save to Firestore
      await db
        .collection("accounts")
        .doc(userId)
        .collection("trades")
        .doc(trade.tradeId)
        .set(trade);

      // Create notification
      const notificationManager = new NotificationManager();
      const notification = notificationManager.createTradeOpenedNotification(trade);

      await db
        .collection("accounts")
        .doc(userId)
        .collection("notifications")
        .doc()
        .set(notification);

      res.json({
        success: true,
        trade: trade,
        message: "Paper trade executed successfully"
      });
    } catch (error) {
      console.error("Error:", error);
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get Daily Statistics
 * GET: /getDailyStats?userId=xxx
 */
exports.getDailyStats = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { userId } = req.query;

      const accountDoc = await db.collection("accounts").doc(userId).get();
      if (!accountDoc.exists) {
        return res.status(404).json({ error: "Account not found" });
      }

      const account = accountDoc.data();
      const plManager = new ProfitLossManager();

      const stats = plManager.getPeriodSummary(account, "daily");

      res.json(stats);
    } catch (error) {
      console.error("Error:", error);
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get Trade History
 * GET: /getTradeHistory?userId=xxx&days=7
 */
exports.getTradeHistory = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { userId, days = 30 } = req.query;

      const tradesRef = db
        .collection("accounts")
        .doc(userId)
        .collection("trades");

      const snapshot = await tradesRef
        .where("status", "==", "CLOSED")
        .orderBy("exitTime", "desc")
        .limit(parseInt(days) * 20) // Rough estimate
        .get();

      const trades = snapshot.docs.map(doc => doc.data());
      const history = new TradeHistory();
      const metrics = history.calculateMetrics(trades);

      res.json({
        trades: trades,
        metrics: metrics,
        count: trades.length
      });
    } catch (error) {
      console.error("Error:", error);
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get Notifications
 * GET: /getNotifications?userId=xxx&limit=20
 */
exports.getNotifications = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { userId, limit = 20 } = req.query;

      const snapshot = await db
        .collection("accounts")
        .doc(userId)
        .collection("notifications")
        .orderBy("createdAt", "desc")
        .limit(parseInt(limit))
        .get();

      const notifications = snapshot.docs.map(doc => doc.data());
      const notificationManager = new NotificationManager();
      const unreadCount = notificationManager.getUnreadCount(notifications);

      res.json({
        notifications: notifications,
        unreadCount: unreadCount
      });
    } catch (error) {
      console.error("Error:", error);
      res.status(500).json({ error: error.message });
    }
  });
});

// =====================
// MARKET TIMING APIS
// =====================

/**
 * Get Market Status
 * GET: /getMarketStatus
 */
exports.getMarketStatus = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const marketStatus = await MarketTiming.getMarketStatusAsync();

      res.json({
        status: "success",
        marketStatus: marketStatus,
        recommendations: MarketTiming.getRecommendedActions(marketStatus.phase)
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get System Health
 * GET: /getSystemHealth
 */
exports.getSystemHealth = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const brokerHealthCheck = new BrokerHealthCheck();
      const marketStatus = await MarketTiming.getMarketStatusAsync();
      const systemHealth = brokerHealthCheck.getSystemHealth();

      res.json({
        timestamp: new Date().toISOString(),
        marketStatus: marketStatus,
        systemHealth: systemHealth,
        diagnostics: {
          shouldFetchLiveData: MarketTiming.shouldFetchLiveData(),
          shouldGenerateSignals: MarketTiming.shouldGenerateSignals(),
          shouldProcessOrders: MarketTiming.shouldProcessOrders()
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Check if Market is Open
 * GET: /isMarketOpen
 */
exports.isMarketOpen = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const isOpen = await MarketTiming.getMarketStatusAsync();

      if (isOpen.isOpen) {
        res.json({
          marketOpen: true,
          timeToClose: MarketTiming.getMinutesUntilClose() + " minutes",
          phase: MarketTiming.getMarketPhase()
        });
      } else {
        res.status(503).json({
          marketOpen: false,
          reason: isOpen.reason,
          holidayName: isOpen.holidayName || null,
          nextOpenTime: isOpen.nextOpenTime,
          timeToOpen: isOpen.timeToOpen ? isOpen.timeToOpen + " minutes" : null
        });
      }
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get Market Schedule
 * GET: /getMarketSchedule
 */
exports.getMarketSchedule = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const today = new Date();
      const year = today.getFullYear();
      const holidays = MarketTiming.getHolidaysByYear(year);

      res.json({
        marketSchedule: {
          regularTradingHours: {
            preOpen: "09:00 - 09:15",
            liveTrading: "09:15 - 15:30",
            postMarket: "15:30 - 16:00"
          },
          tradingDays: "Monday - Friday (excluding holidays)",
          holidays: holidays,
          currentYear: year,
          totalHolidaysThisYear: holidays.length
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

module.exports = exports;
