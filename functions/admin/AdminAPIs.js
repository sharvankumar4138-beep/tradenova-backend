/**
 * admin/index.js - Admin Panel Cloud Functions APIs
 */

const functions = require("firebase-functions");
const cors = require("cors");
const AdminAuthManager = require("./AdminAuthManager");
const UserManager = require("./UserManager");
const SubscriptionManager = require("./SubscriptionManager");
const AnalyticsManager = require("./AnalyticsManager");

const corsHandler = cors({ origin: true });

// =====================
// AUTHENTICATION APIS
// =====================

/**
 * Admin Login
 * POST: /admin/login
 */
exports.adminLogin = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: "Email and password required" });
      }

      const authManager = new AdminAuthManager();
      const result = await authManager.verifyAdmin({ email, password });

      if (!result.success) {
        return res.status(401).json({ error: result.error });
      }

      const session = authManager.createSession(result.user);

      res.json({
        success: true,
        session: session
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Validate Admin Token
 * POST: /admin/validateToken
 */
exports.validateAdminToken = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ error: "Token required" });
      }

      const authManager = new AdminAuthManager();
      const validation = authManager.validateAdminToken(token);

      res.json(validation);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

// =====================
// USER MANAGEMENT APIS
// =====================

/**
 * Get All Users
 * GET: /admin/users?page=1&limit=50&search=...
 */
exports.getUsers = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { token } = req.headers;
      const authManager = new AdminAuthManager();

      if (!authManager.hasPermission(token, "manage_users")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const userManager = new UserManager();
      const users = await userManager.getUsers(req.query);

      res.json(users);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get User Details
 * GET: /admin/users/{userId}
 */
exports.getUserDetails = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { userId } = req.query;
      const { token } = req.headers;

      const authManager = new AdminAuthManager();
      if (!authManager.hasPermission(token, "manage_users")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const userManager = new UserManager();
      const user = await userManager.getUserDetails(userId);

      res.json(user);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Update User
 * PUT: /admin/users/{userId}
 */
exports.updateUser = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { userId } = req.query;
      const { token } = req.headers;

      const authManager = new AdminAuthManager();
      if (!authManager.hasPermission(token, "manage_users")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const userManager = new UserManager();
      const result = await userManager.updateUser(userId, req.body);

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Suspend User
 * POST: /admin/users/{userId}/suspend
 */
exports.suspendUser = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { userId } = req.query;
      const { reason } = req.body;
      const { token } = req.headers;

      const authManager = new AdminAuthManager();
      if (!authManager.hasPermission(token, "manage_users")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const userManager = new UserManager();
      const result = await userManager.suspendUser(userId, reason);

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Delete User
 * DELETE: /admin/users/{userId}
 */
exports.deleteUser = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { userId } = req.query;
      const { token } = req.headers;

      const authManager = new AdminAuthManager();
      if (!authManager.hasPermission(token, "manage_users")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const userManager = new UserManager();
      const result = await userManager.deleteUser(userId);

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

// =====================
// SUBSCRIPTION APIS
// =====================

/**
 * Get Subscription Plans
 * GET: /admin/subscriptions/plans
 */
exports.getSubscriptionPlans = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const plans = SubscriptionManager.getPlans();
      res.json({ plans: plans });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get Subscription Stats
 * GET: /admin/subscriptions/stats
 */
exports.getSubscriptionStats = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { token } = req.headers;

      const authManager = new AdminAuthManager();
      if (!authManager.hasPermission(token, "manage_subscriptions")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const subManager = new SubscriptionManager();
      const stats = await subManager.getSubscriptionStats();

      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get Revenue Analytics
 * GET: /admin/subscriptions/revenue?startDate=...&endDate=...
 */
exports.getRevenueAnalytics = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { token } = req.headers;

      const authManager = new AdminAuthManager();
      if (!authManager.hasPermission(token, "manage_subscriptions")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const subManager = new SubscriptionManager();
      const analytics = await subManager.getRevenueAnalytics(req.query);

      res.json(analytics);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

// =====================
// ANALYTICS APIS
// =====================

/**
 * Get Dashboard Analytics
 * GET: /admin/analytics/dashboard
 */
exports.getDashboardAnalytics = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { token } = req.headers;

      const authManager = new AdminAuthManager();
      if (!authManager.hasPermission(token, "view_analytics")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const analyticsManager = new AnalyticsManager();
      const analytics = await analyticsManager.getDashboardAnalytics();

      res.json(analytics);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get Trading Analytics
 * GET: /admin/analytics/trading?startDate=...&endDate=...
 */
exports.getTradingAnalytics = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { token } = req.headers;

      const authManager = new AdminAuthManager();
      if (!authManager.hasPermission(token, "view_analytics")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const analyticsManager = new AnalyticsManager();
      const analytics = await analyticsManager.getTradingAnalytics(req.query);

      res.json(analytics);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get Signal Analytics
 * GET: /admin/analytics/signals
 */
exports.getSignalAnalytics = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { token } = req.headers;

      const authManager = new AdminAuthManager();
      if (!authManager.hasPermission(token, "view_analytics")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const analyticsManager = new AnalyticsManager();
      const analytics = await analyticsManager.getSignalAnalytics();

      res.json(analytics);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get User Engagement Analytics
 * GET: /admin/analytics/engagement
 */
exports.getUserEngagementAnalytics = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { token } = req.headers;

      const authManager = new AdminAuthManager();
      if (!authManager.hasPermission(token, "view_analytics")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const analyticsManager = new AnalyticsManager();
      const analytics = await analyticsManager.getUserEngagementAnalytics();

      res.json(analytics);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

/**
 * Get System Health
 * GET: /admin/analytics/system-health
 */
exports.getSystemHealth = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const { token } = req.headers;

      const authManager = new AdminAuthManager();
      if (!authManager.hasPermission(token, "system_settings")) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const analyticsManager = new AnalyticsManager();
      const health = await analyticsManager.getSystemHealthMetrics();

      res.json(health);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
});

module.exports = exports;
