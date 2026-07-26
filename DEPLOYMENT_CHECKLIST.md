/**
 * DEPLOYMENT_CHECKLIST.md
 * Step-by-step guide to deploy market timing backend to Firebase
 */

# Deployment Checklist & Quick Start

## 🚀 Pre-Deployment (5 minutes)

### 1. Verify All Files Exist
```bash
# Navigate to functions directory
cd functions

# Check market timing files
ls -la market/
# Expected output:
# - BrokerHealthCheck.js  (✓)
# - LiveDataEngine.js     (✓)
# - MarketTiming.js       (✓)

# Check main files
ls -la
# Expected output:
# - index.js              (✓)
# - package.json          (✓)
```

### 2. Install Dependencies
```bash
cd functions

# Install Node dependencies
npm install

# Verify installations
npm list firebase-admin cors
```

### 3. Test Locally
```bash
# Start Firebase emulator
firebase emulators:start --only functions

# In another terminal, test endpoints
curl http://localhost:5001/getMarketStatus
# Expected: { "status": "success", "marketStatus": {...} }

curl http://localhost:5001/isMarketOpen
# Expected: { "marketOpen": true/false, ... }
```

---

## 🔧 Environment Setup (5 minutes)

### 1. Create .env File
```bash
# functions/.env
ZERODHA_API_KEY=your_zerodha_key
ZERODHA_API_SECRET=your_zerodha_secret

ANGELONE_API_KEY=your_angelone_key
ANGELONE_CLIENT_CODE=your_client_code

UPSTOX_API_KEY=your_upstox_key
UPSTOX_CLIENT_ID=your_client_id

FIREBASE_PROJECT_ID=your_firebase_project_id
```

### 2. Verify Firebase Configuration
```bash
# Check firebase.json
cat firebase.json

# Expected structure:
# {
#   "functions": {
#     "source": "functions"
#   },
#   "emulators": {
#     "functions": {
#       "port": 5001
#     }
#   }
# }
```

### 3. Configure Firestore Rules
```bash
# Update firestore.rules with role-based access
# Ensure rules include market timing operations
cat firestore/rules/firestore.rules
```

---

## 📦 Deployment Steps (10 minutes)

### Step 1: Build & Compile
```bash
# From functions directory
npm run lint

# Expected output: No errors

npm run build

# Expected output: Build successful
```

### Step 2: Deploy to Firebase
```bash
# Deploy functions only
firebase deploy --only functions

# OR deploy everything
firebase deploy

# Expected output:
# ✓ functions[generateAISignal] deployed successfully
# ✓ functions[generateSignalWithLevels] deployed successfully
# ✓ functions[getMarketStatus] deployed successfully
# ✓ functions[getSystemHealth] deployed successfully
# ✓ functions[isMarketOpen] deployed successfully
# ✓ functions[getMarketSchedule] deployed successfully
# ... (other functions)
```

### Step 3: Verify Deployment
```bash
# Check deployed functions
firebase functions:list

# Expected: All functions listed with HTTPS URLs
```

---

## ✅ Post-Deployment Verification (10 minutes)

### 1. Test Production Endpoints
```bash
# Get your Firebase function URL
firebase functions:describe generateAISignal

# Test market status (should return current status)
curl https://<REGION>-<PROJECT>.cloudfunctions.net/getMarketStatus

# Expected Response:
# {
#   "status": "success",
#   "marketStatus": {
#     "isOpen": true/false,
#     "phase": "LIVE|CLOSED|...",
#     "reason": "MARKET_OPEN|MARKET_CLOSED|..."
#   }
# }
```

### 2. Test During Market Hours
```bash
# During 09:15-15:30 (Mon-Fri)
curl https://<REGION>-<PROJECT>.cloudfunctions.net/isMarketOpen

# Expected Response (if 09:15-15:30):
# {
#   "marketOpen": true,
#   "timeToClose": "45 minutes",
#   "phase": "LIVE"
# }

# Outside market hours:
# {
#   "marketOpen": false,
#   "reason": "MARKET_CLOSED",
#   "nextOpenTime": "2024-07-29T09:15:00Z"
# }
```

### 3. Test System Health
```bash
curl https://<REGION>-<PROJECT>.cloudfunctions.net/getSystemHealth

# Expected Response:
# {
#   "timestamp": "2024-07-26T10:30:00Z",
#   "marketStatus": {...},
#   "systemHealth": {
#     "systemStatus": "HEALTHY",
#     "connectedBrokers": 2,
#     "totalBrokers": 2
#   },
#   "diagnostics": {...}
# }
```

### 4. Monitor Logs
```bash
# View real-time function logs
firebase functions:log

# OR view specific function logs
firebase functions:log --follow generateAISignal
```

---

## 🔌 Broker Configuration (15 minutes)

### 1. Initialize Brokers
```javascript
// In your backend initialization
const BrokerHealthCheck = require("./functions/market/BrokerHealthCheck");

const brokerHealth = new BrokerHealthCheck();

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
```

### 2. Test Broker Connections
```bash
# Call health check endpoint
curl https://<REGION>-<PROJECT>.cloudfunctions.net/getSystemHealth

# Verify all brokers are connected
# Expected: { "systemStatus": "HEALTHY", "connectedBrokers": 2, "totalBrokers": 2 }

# If any broker shows disconnected, check:
# - API keys are correct
# - Broker API is accessible
# - Network connectivity is good
```

### 3. Test Auto-Reconnection
```bash
# Simulate broker disconnect by blocking API
# Stop broker API service (for testing)

# Monitor logs
firebase functions:log

# Expected behavior:
# - Broker disconnected detected
# - Exponential backoff started (5s, 10s, 20s, 40s, 80s)
# - Auto-reconnection attempted
# - System health shows reconnection progress
```

---

## 📊 Monitoring Setup (10 minutes)

### 1. Firebase Console
```
1. Go to Firebase Console (console.firebase.google.com)
2. Select your project
3. Navigate to Functions
4. Monitor:
   - Function invocations
   - Response times
   - Error rates
```

### 2. Google Cloud Monitoring
```
1. Go to Google Cloud Console (console.cloud.google.com)
2. Navigate to Monitoring > Dashboards
3. Create custom dashboard with:
   - Function execution times
   - Error rates by function
   - Memory usage
   - CPU usage
4. Set up alerts for:
   - High error rates (> 5%)
   - Slow functions (> 10s)
   - Connection failures
```

### 3. Custom Monitoring Dashboard
```javascript
// Create a monitoring endpoint
exports.monitoringDashboard = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    const status = await getSystemStatus();
    res.json({
      timestamp: new Date().toISOString(),
      marketStatus: status.marketStatus,
      brokerHealth: status.brokerHealth,
      functionStats: {
        generateAISignal: { calls: 1245, errors: 5, avgLatency: "52ms" },
        getMarketStatus: { calls: 3421, errors: 0, avgLatency: "12ms" },
        // ... other functions
      },
      recommendations: status.recommendations
    });
  });
});
```

### 4. Set Up Alerts
```
Configure alerts in Google Cloud Console:

- Broker Disconnection Alert
  Condition: systemHealth.connectedBrokers < totalBrokers
  Notification: Email to admin@tradingapp.com

- High Error Rate Alert
  Condition: Error rate > 5%
  Notification: SMS to admin phone

- Slow Function Alert
  Condition: Response time > 10s
  Notification: Email + Slack notification

- Market Close Alert
  Time: 15:30 IST
  Action: Verify live engine stopped, archive trades

- Pre-Market Alert
  Time: 08:45 IST
  Action: Verify brokers connected, system ready
```

---

## 🚨 Rollback Procedure (if needed)

### If Issues After Deployment:

```bash
# View current function versions
firebase functions:describe <function-name>

# List deployment history
gcloud functions list

# Rollback to previous version
firebase deploy --only functions:generateAISignal --force

# OR completely rollback deployment
gcloud functions delete <function-name>
```

---

## 📈 Post-Deployment Checklist

### Day 1 (First Day of Trading)
- [ ] Monitor market status API during market hours
- [ ] Verify signals are generated only 09:15-15:30
- [ ] Check broker connections are stable
- [ ] Monitor system health metrics
- [ ] Verify cost savings in Firebase billing

### Week 1
- [ ] Monitor error rates
- [ ] Test market close handling (15:30)
- [ ] Test market open handling (09:15)
- [ ] Verify weekend processing stops
- [ ] Monitor broker latencies

### Month 1
- [ ] Review cost savings vs expectations
- [ ] Analyze performance metrics
- [ ] Test holiday calendar accuracy
- [ ] Plan backup broker setup (if needed)
- [ ] Review user feedback

---

## 🎯 Cost Monitoring

### Firebase Billing Dashboard
1. Go to Firebase Console
2. Navigate to Billing
3. Enable billing alerts:
   - Monthly budget: ₹10,000 (adjust as needed)
   - Alert threshold: 50% of budget

### Expected Costs (Monthly)
```
Cloud Functions:
- Function invocations: ~1.2M/month (₹₹250-500)
- Compute time: ~5 hours/day × 22 trading days (₹500-800)

Firestore:
- Reads: ~50K/day (₹₹200-300)
- Writes: ~10K/day (₹₹100-150)
- Storage: ~10GB (₹₹100)

Cloud Storage: ~₹100
Cloud Scheduler: ~₹50

Total Estimated: ₹1,500-2,000/month
```

---

## 🔐 Security Verification

### Before Going Live:

- [ ] All API keys in environment variables (not in code)
- [ ] Firestore rules restrict market timing API calls
- [ ] CORS properly configured (only allow your domains)
- [ ] Admin endpoints require authentication
- [ ] Sensitive logs don't expose user data
- [ ] HTTPS enforced on all endpoints
- [ ] Rate limiting configured

```javascript
// Example CORS configuration
const corsHandler = cors({
  origin: [
    "https://yourapp.com",
    "https://admin.yourapp.com",
    "http://localhost:3000" // dev only
  ],
  credentials: true
});
```

---

## ✨ Performance Optimization

### After 1 Week in Production:

1. **Analyze Response Times**
   - Get slowest endpoints
   - Optimize database queries
   - Consider caching

2. **Optimize Data Fetching**
   - Batch indicator calculations
   - Cache market status (5-second TTL)
   - Reduce database calls

3. **Monitor Memory Usage**
   - Identify memory leaks
   - Optimize broker health checks
   - Streamline data processing

---

## 📞 Troubleshooting

### Issue: "Market is not open" always returned
```
Solution:
1. Check server time is set correctly
2. Verify NSE timezone (IST = UTC+5:30)
3. Check MarketTiming.js logic
4. Manually test: new Date().toISOString()
```

### Issue: Broker connections failing
```
Solution:
1. Verify API keys are correct
2. Check broker API is accessible
3. Test API endpoint manually: curl <broker-api>
4. Verify network connectivity
5. Check firewall rules
```

### Issue: High latency
```
Solution:
1. Check broker API latency
2. Optimize database queries
3. Enable Cloud Function memory scaling
4. Consider regional deployment
5. Use CDN for static assets
```

### Issue: High costs
```
Solution:
1. Verify market timing is working (shouldn't fetch 24/7)
2. Check for infinite loops
3. Optimize database writes (batch operations)
4. Reduce function invocation frequency
5. Consider using Cloud Tasks for scheduling
```

---

## 🎓 Training & Documentation

### For Your Team:

1. **Provide Documentation**
   - Share MARKET_TIMING_GUIDE.md
   - Share API_DOCUMENTATION.md
   - Share this deployment checklist

2. **Create Training Video**
   - How market timing works
   - How to monitor system health
   - How to handle alerts
   - How to troubleshoot

3. **Set Up On-Call Rotation**
   - Who handles alerts
   - Escalation procedures
   - Response SLA (should be < 5 minutes)

---

## ✅ Final Verification Checklist

- [ ] All market timing modules deployed
- [ ] All new API endpoints functional
- [ ] Market status reflects accurate times
- [ ] Signal generation blocked outside market hours
- [ ] Broker health monitoring active
- [ ] Auto-reconnection tested
- [ ] System health dashboard accessible
- [ ] Logs being captured and monitored
- [ ] Alerts configured and tested
- [ ] Cost monitoring enabled
- [ ] Security rules verified
- [ ] Team trained on monitoring
- [ ] Documentation updated
- [ ] Performance baseline established

---

## 🎉 You're Ready!

Your production backend with market timing is now live!

**Next Steps:**
1. Monitor first day of trading
2. Collect performance metrics
3. Gather user feedback
4. Plan Android app integration
5. Set up payment gateway for subscriptions

---

**Deployment Status**: ✅ Ready to Deploy
**Estimated Deployment Time**: 30-45 minutes
**Estimated Testing Time**: 1-2 hours (market hours)

**Questions?** Check [MARKET_TIMING_GUIDE.md](MARKET_TIMING_GUIDE.md) or [API_DOCUMENTATION.md](API_DOCUMENTATION.md)
