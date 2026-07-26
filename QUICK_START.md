/**
 * QUICK_START.md
 * Get up and running in 10 minutes
 */

# Quick Start Guide

## Prerequisites
- Node.js 18+
- Firebase Account
- Firebase CLI installed
- Android Studio (for app development)

---

## Step 1: Setup Firebase Project (2 mins)

```bash
# Create new Firebase project at https://console.firebase.google.com
# Note: project-id

# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize in backend directory
cd backend
firebase init
```

---

## Step 2: Deploy Cloud Functions (3 mins)

```bash
# Install dependencies
cd functions
npm install

# Deploy all functions
firebase deploy --only functions

# Or deploy specific function
firebase deploy --only functions:generateAISignal
```

---

## Step 3: Deploy Firestore Rules (1 min)

```bash
firebase deploy --only firestore:rules
```

---

## Step 4: Test APIs (2 mins)

### Test Signal Generation

```bash
curl -X POST https://region-projectid.cloudfunctions.net/generateAISignal \
  -H "Content-Type: application/json" \
  -d '{
    "ema": 50,
    "rsi": 65,
    "macd": 10,
    "vwap": 25250,
    "volume": 80,
    "priceAction": 75,
    "marketStructure": 70,
    "supportResistance": 60,
    "retest": 85,
    "atr": 50,
    "gap": 10,
    "news": 20
  }'
```

### Expected Response
```json
{
  "aiScore": 92,
  "signal": "CALL BUY",
  "confidence": "HIGH",
  "category": "STRONG_CALL",
  "color": "#00FF00",
  "shouldTrade": true
}
```

---

## Step 5: Create Test User (2 mins)

```bash
# In Firebase Console:
# 1. Go to Authentication
# 2. Create new user
# 3. Go to Firestore
# 4. Create document: accounts/{userId}
```

Sample account document:
```json
{
  "userId": "test-user-123",
  "email": "test@example.com",
  "displayName": "Test User",
  "initialBalance": 100000,
  "currentBalance": 100000,
  "dailyLoss": 0,
  "maxDailyLoss": 5000,
  "totalTrades": 0,
  "maxTrades": 20,
  "openPositions": 0,
  "maxOpenPositions": 5,
  "availableMargin": 100000,
  "marginRequired": 0,
  "profitLossTracking": {
    "daily": { "profit": 0, "loss": 0, "trades": 0 },
    "weekly": { "profit": 0, "loss": 0, "trades": 0 },
    "monthly": { "profit": 0, "loss": 0, "trades": 0 }
  }
}
```

---

## Step 6: Execute First Paper Trade

```bash
curl -X POST https://region-projectid.cloudfunctions.net/executePaperTrade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test-user-123",
    "signal": {
      "aiScore": 92,
      "signal": "CALL BUY",
      "confidence": "HIGH",
      "symbol": "NIFTY",
      "timeframe": "15m",
      "tradeLevel": {
        "entry": 25250,
        "stopLoss": 25200,
        "target": 25350
      }
    },
    "tradeParams": {
      "quantity": 1,
      "leverage": 1
    }
  }'
```

---

## Step 7: Get Daily Statistics

```bash
curl -X GET "https://region-projectid.cloudfunctions.net/getDailyStats?userId=test-user-123"
```

---

## Step 8: Setup Android App

### In Android Project (build.gradle)
```gradle
dependencies {
    implementation 'com.google.firebase:firebase-firestore:24.8.0'
    implementation 'com.google.firebase:firebase-functions:20.3.1'
    implementation 'com.squareup.retrofit2:retrofit:2.9.0'
    implementation 'com.squareup.retrofit2:converter-gson:2.9.0'
}
```

### API Service Class
```kotlin
interface TradingApiService {
    @POST("generateAISignal")
    suspend fun generateSignal(@Body indicators: IndicatorValues): ApiResponse<AiSignal>
    
    @POST("executePaperTrade")
    suspend fun executePaperTrade(@Body trade: ExecuteTradeRequest): ApiResponse<PaperTrade>
    
    @GET("getDailyStats")
    suspend fun getDailyStats(@Query("userId") userId: String): DailyStatistics
    
    @GET("getTradeHistory")
    suspend fun getTradeHistory(
        @Query("userId") userId: String,
        @Query("days") days: Int = 30
    ): TradeHistoryResponse
}
```

### Usage in Activity
```kotlin
val signal = apiService.generateSignal(indicatorValues)
if (signal.shouldTrade) {
    val trade = apiService.executePaperTrade(ExecuteTradeRequest(
        userId = currentUser.uid,
        signal = signal,
        tradeParams = TradeParams(quantity = 1)
    ))
    // Update UI with trade result
}
```

---

## Environment Variables

Create `.env` file in functions directory:
```
FIREBASE_API_KEY=xxx
FIREBASE_PROJECT_ID=xxx
JWT_SECRET=your-secret-key
ADMIN_EMAIL_DOMAIN=@trading.com
NODE_ENV=production
```

---

## Local Development

### Start Emulator
```bash
firebase emulators:start
```

### Access Emulator UI
```
http://localhost:4000
```

### Deploy to Emulator
```bash
firebase deploy --only functions --debug
```

---

## Monitoring

### View Logs
```bash
firebase functions:log
```

### Check Deployment Status
```bash
firebase deploy:list
```

---

## Troubleshooting

### Function Deployment Failed
```bash
# Clear cache
rm -rf functions/node_modules
npm install --prefix functions

# Deploy with debug
firebase deploy --only functions --debug
```

### Permission Denied Error
```bash
# Update Firestore rules
firebase deploy --only firestore:rules
```

### CORS Error
Check `cors()` configuration in function - should be:
```javascript
const corsHandler = cors({ origin: true });
```

---

## Next Steps

1. ✅ Setup Firebase
2. ✅ Deploy Cloud Functions
3. ✅ Deploy Firestore Rules
4. ⬜ Integrate Android app
5. ⬜ Setup payment gateway
6. ⬜ Configure email notifications
7. ⬜ Deploy to production
8. ⬜ Monitor and optimize

---

## Production Checklist

- [ ] Enable Firestore backups
- [ ] Setup Cloud Monitoring
- [ ] Configure email alerts
- [ ] Enable API rate limiting
- [ ] Setup SSL certificates
- [ ] Configure CDN
- [ ] Setup analytics tracking
- [ ] Create admin users
- [ ] Test failover procedures
- [ ] Document API changes

---

## Performance Tips

1. Use indexes for frequently queried fields
2. Implement caching in Cloud Functions
3. Use batched writes for multiple documents
4. Optimize query patterns
5. Monitor function execution time
6. Set up alerts for high latency

---

## Resources

- [Firebase Console](https://console.firebase.google.com)
- [Cloud Functions Docs](https://firebase.google.com/docs/functions)
- [Firestore Docs](https://firebase.google.com/docs/firestore)
- [Firebase CLI Reference](https://firebase.google.com/docs/cli)

---

**Status**: 🟢 Ready to Deploy

Good luck with your AI Trading App! 🚀
