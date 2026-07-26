/**
 * API_DOCUMENTATION.md
 * Complete API Reference for Frontend Integration
 */

# API Documentation

## Base URL
```
https://region-projectid.cloudfunctions.net
```

## Authentication
All requests (except login) require:
```
Headers: {
  "Authorization": "Bearer YOUR_TOKEN",
  "Content-Type": "application/json"
}
```

---

## PART 7: AI SIGNAL APIs

### 1. Generate AI Signal

**Endpoint**: `POST /generateAISignal`

**Request**:
```json
{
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
  "news": 20,
  "symbol": "NIFTY",
  "timeframe": "15m"
}
```

**Response**:
```json
{
  "aiScore": 92,
  "signal": "CALL BUY",
  "confidence": "HIGH",
  "category": "STRONG_CALL",
  "color": "#00FF00",
  "shouldTrade": true,
  "timestamp": 1234567890,
  "symbol": "NIFTY",
  "timeframe": "15m",
  "indicators": { ... }
}
```

**Status Codes**:
- `200`: Success
- `400`: Invalid indicators
- `500`: Server error

---

### 2. Generate Signal with Trade Levels

**Endpoint**: `POST /generateSignalWithLevels`

**Request**:
```json
{
  "indicators": { ... },
  "priceInfo": {
    "currentPrice": 25250,
    "atr": 50
  }
}
```

**Response**:
```json
{
  "aiScore": 92,
  "signal": "CALL BUY",
  "confidence": "HIGH",
  "shouldTrade": true,
  "tradeLevel": {
    "entry": 25250,
    "stopLoss": 25200,
    "target": 25350
  }
}
```

---

## PART 8: PAPER TRADING APIs

### 3. Validate Signal

**Endpoint**: `POST /validateSignal`

**Request**:
```json
{
  "signal": { ... },
  "options": {
    "minScore": 85,
    "minConfidence": "MEDIUM",
    "allowWait": false
  }
}
```

**Response**:
```json
{
  "isValid": true,
  "errors": [],
  "warnings": ["Low confidence"],
  "signal": { ... }
}
```

---

### 4. Check Risk Eligibility

**Endpoint**: `POST /checkRisk`

**Request**:
```json
{
  "userId": "user123"
}
```

**Response**:
```json
{
  "canTrade": true,
  "reasons": [],
  "risk": "LOW",
  "recommendations": ["Position size is optimal"],
  "accountHealth": {
    "drawdownPercent": "5%",
    "riskLevel": "LOW"
  }
}
```

---

### 5. Execute Paper Trade

**Endpoint**: `POST /executePaperTrade`

**Request**:
```json
{
  "userId": "user123",
  "signal": { ... },
  "tradeParams": {
    "quantity": 1,
    "leverage": 1
  }
}
```

**Response**:
```json
{
  "success": true,
  "trade": {
    "tradeId": "TRADE_xyz",
    "status": "OPEN",
    "type": "CALL",
    "entry": 25250,
    "stopLoss": 25200,
    "target": 25350,
    "entryTime": "2024-07-26T10:30:00Z",
    "profit": 0,
    "loss": 0
  },
  "message": "Paper trade executed successfully"
}
```

---

### 6. Get Daily Statistics

**Endpoint**: `GET /getDailyStats?userId=user123`

**Response**:
```json
{
  "period": "daily",
  "totalTrades": 12,
  "wins": 8,
  "losses": 4,
  "breakEven": 0,
  "winRate": "66.67%",
  "totalProfit": 2150,
  "totalLoss": 500,
  "netProfit": 1650,
  "avgWin": 268.75,
  "avgLoss": 125,
  "profitFactor": 4.3
}
```

---

### 7. Get Trade History

**Endpoint**: `GET /getTradeHistory?userId=user123&days=30`

**Response**:
```json
{
  "trades": [
    {
      "tradeId": "TRADE_xyz",
      "status": "CLOSED",
      "type": "CALL",
      "entry": 25250,
      "exitPrice": 25350,
      "profit": 100,
      "result": "WIN",
      "profitLossPercent": 0.4
    }
  ],
  "metrics": {
    "totalTrades": 50,
    "winningTrades": 35,
    "losingTrades": 15,
    "winRate": "70%",
    "totalProfit": 5500,
    "totalLoss": 1200,
    "netProfit": 4300,
    "profitFactor": 4.58,
    "expectancy": 86
  },
  "count": 50
}
```

---

### 8. Get Notifications

**Endpoint**: `GET /getNotifications?userId=user123&limit=20`

**Response**:
```json
{
  "notifications": [
    {
      "notificationId": "NOTIF_123",
      "type": "TRADE_CLOSED",
      "title": "🎉 Trade Won - ₹150",
      "body": "TARGET_HIT | P&L: 0.6%",
      "priority": "HIGH",
      "read": false,
      "createdAt": 1234567890,
      "trade": { ... }
    }
  ],
  "unreadCount": {
    "total": 5,
    "byType": {
      "SIGNAL": 2,
      "TRADE_CLOSED": 3
    }
  }
}
```

---

## PART 9: ADMIN PANEL APIs

### 9. Admin Login

**Endpoint**: `POST /admin/login`

**Request**:
```json
{
  "email": "admin@trading.com",
  "password": "securepassword"
}
```

**Response**:
```json
{
  "success": true,
  "session": {
    "sessionId": "SESSION_xyz",
    "adminId": "admin123",
    "adminEmail": "admin@trading.com",
    "role": "ADMIN",
    "permissions": ["manage_users", "manage_subscriptions", "view_analytics"],
    "token": "eyJhbGc...",
    "expiresAt": 1234567890
  }
}
```

---

### 10. Get All Users

**Endpoint**: `GET /admin/users?page=1&limit=50&search=john`

**Headers**:
```
Authorization: Bearer ADMIN_TOKEN
```

**Response**:
```json
{
  "page": 1,
  "limit": 50,
  "totalCount": 152,
  "users": [
    {
      "userId": "user123",
      "email": "user@example.com",
      "displayName": "John Doe",
      "createdAt": 1234567890,
      "subscription": "PRO",
      "status": "ACTIVE",
      "totalTrades": 45,
      "winRate": "65%"
    }
  ]
}
```

---

### 11. Get Dashboard Analytics

**Endpoint**: `GET /admin/analytics/dashboard`

**Response**:
```json
{
  "summary": {
    "totalUsers": 1250,
    "activeUsers": 890,
    "totalTrades": 45000,
    "averageWinRate": "62%",
    "totalProfit": 850000,
    "totalSignalsGenerated": 125000
  },
  "charts": {
    "userGrowth": [ ... ],
    "signalDistribution": [ ... ],
    "tradeResults": { "wins": 28000, "losses": 17000 },
    "revenueChart": [ ... ]
  },
  "topPerformers": [ ... ],
  "alerts": [ ... ]
}
```

---

### 12. Get Trading Analytics

**Endpoint**: `GET /admin/analytics/trading?startDate=2024-07-01&endDate=2024-07-26`

**Response**:
```json
{
  "period": { "startDate": "2024-07-01", "endDate": "2024-07-26" },
  "totalTrades": 45000,
  "wins": 28000,
  "losses": 17000,
  "winRate": "62%",
  "avgWin": 125,
  "avgLoss": 85,
  "profitFactor": 1.47,
  "totalProfit": 850000,
  "topSymbols": ["NIFTY", "BANKNIFTY", "SENSEX"],
  "timeframeDistribution": { "1m": 0.2, "5m": 0.3, "15m": 0.5 },
  "data": [ ... ]
}
```

---

### 13. Get Subscription Stats

**Endpoint**: `GET /admin/subscriptions/stats`

**Response**:
```json
{
  "totalActiveSubscriptions": 450,
  "byPlan": {
    "free": 800,
    "basic": 300,
    "pro": 120,
    "elite": 30
  },
  "mrr": 165000,
  "arpu": 365,
  "churnRate": "5%",
  "conversionRate": "18%"
}
```

---

### 14. Update User

**Endpoint**: `PUT /admin/users/{userId}`

**Request**:
```json
{
  "displayName": "New Name",
  "email": "newemail@example.com"
}
```

**Response**:
```json
{
  "success": true,
  "userId": "user123",
  "updates": { ... },
  "updatedAt": 1234567890
}
```

---

### 15. Suspend User

**Endpoint**: `POST /admin/users/{userId}/suspend`

**Request**:
```json
{
  "reason": "Violation of trading terms"
}
```

**Response**:
```json
{
  "success": true,
  "userId": "user123",
  "status": "SUSPENDED",
  "reason": "Violation of trading terms",
  "suspendedAt": 1234567890
}
```

---

## Error Responses

All APIs return consistent error format:

```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "timestamp": 1234567890
}
```

**Common Error Codes**:
- `UNAUTHORIZED`: Missing or invalid token
- `FORBIDDEN`: Insufficient permissions
- `NOT_FOUND`: Resource not found
- `VALIDATION_ERROR`: Invalid request data
- `SERVER_ERROR`: Internal server error
- `RATE_LIMIT_EXCEEDED`: Too many requests

---

## Rate Limiting

API rate limits:
- Per user: 100 requests/minute
- Admin: 500 requests/minute
- Shared limit: 1000 requests/second

---

## Webhooks (Future)

```
POST /webhooks/order-execution
POST /webhooks/signal-alert
POST /webhooks/subscription-event
```

---

**API Version**: 1.0
**Last Updated**: July 2024
