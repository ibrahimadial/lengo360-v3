# Lengo Pay API Integration Guide

## Overview

Lengo Pay provides **TWO different APIs** for different payment types:

### API v1 (App) - Client Invoice Payments
- **Base URL**: `https://portal.lengopay.com`
- **Usage**: Payment of client invoices in the main app
- **Configuration Table**: `payment_settings`
- **Authentication**: Basic Auth with `lengo_pay_license_key`
- **Website ID**: `lengo_pay_website_id`

### API v2 (Portal) - Subscription Payments
- **Base URL**: `https://portal.lengopay.com`
- **Usage**: Platform subscription and upgrade payments
- **Configuration Table**: `lengo_pay_settings`
- **Authentication**: Basic Auth with `license_key`
- **Website ID**: `site_id`

---

## API v1 Endpoints (Client Invoices)

### Initiate Payment
```
POST https://portal.lengopay.com/api/v1/payments
```

**Request Body:**
```json
{
  "websiteid": "your-website-id",
  "amount": "10000",
  "currency": "GNF",
  "return_url": "https://your-app.com/success",
  "failure_url": "https://your-app.com/failure",
  "callback_url": "https://your-api.com/webhook"
}
```

**Response:**
```json
{
  "status": "Success",
  "pay_id": "unique-payment-id",
  "payment_url": "https://portal.lengopay.com/pay/xxx",
  "message": "Payment initiated successfully"
}
```

### Check Transaction Status
```
POST https://portal.lengopay.com/api/v1/transaction/status
```

**Request Body:**
```json
{
  "pay_id": "unique-payment-id",
  "websiteid": "your-website-id"
}
```

**Response:**
```json
{
  "status": "completed",
  "pay_id": "unique-payment-id",
  "amount": "10000",
  "message": "Payment completed successfully"
}
```

### Cash In Request
```
POST https://portal.lengopay.com/api/v1/cashin/request
```

---

## API v2 Endpoints (Portal Subscriptions)

### Initiate Payment
```
POST https://portal.lengopay.com/api/v2/payments
```

**Request Body:**
```json
{
  "websiteid": "your-site-id",
  "amount": "50000",
  "currency": "GNF",
  "type_account": "lp-om-gn",
  "account": "224xxxxxxxx",
  "callback_url": "https://your-api.com/webhook"
}
```

**Response:**
```json
{
  "status": "Success",
  "pay_id": "unique-payment-id",
  "message": "Payment initiated successfully"
}
```

### Check Transaction Status
```
POST https://portal.lengopay.com/api/v2/transaction/status
```

**Request Body:**
```json
{
  "pay_id": "unique-payment-id",
  "websiteid": "your-site-id"
}
```

---

## Edge Functions Mapping

### API v1 (Client Invoices)
| Function | Endpoint | Purpose |
|----------|----------|---------|
| `generate-payment-link` | `/api/v1/payments` | Generate payment links for invoices |
| `lengo-pay-payment` | `/api/v1/payments` | Direct payment initiation |
| `lengo-pay-payment/cashin` | `/api/v1/cashin/request` | Cash in requests |
| `lengo-pay-payment/status` | `/api/v1/transaction/status` | Check payment status |
| `check-payment-status` | `/api/v1/transaction/status` | Auto-detect for invoices |

### API v2 (Portal Subscriptions)
| Function | Endpoint | Purpose |
|----------|----------|---------|
| `subscription-payment` | `/api/v2/payments` | Process subscription payments |
| `check-payment-status` | `/api/v2/transaction/status` | Auto-detect for subscriptions |

---

## Configuration Tables

### payment_settings (API v1 - Client Invoices)
```sql
{
  lengo_pay_enabled: boolean,
  lengo_pay_license_key: text,
  lengo_pay_website_id: text,
  lengo_pay_base_url: text,
  lengo_pay_callback_url: text,
  lengo_pay_api_version: text
}
```

### lengo_pay_settings (API v2 - Portal Subscriptions)
```sql
{
  enabled: boolean,
  license_key: text,
  site_id: text,
  base_url: text,
  callback_url: text,
  supported_accounts: text
}
```

---

## Authentication

Both APIs use **Basic Authentication**:

```typescript
const authHeader = `Basic ${license_key}`;

fetch(apiUrl, {
  headers: {
    'Authorization': authHeader,
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  }
});
```

---

## Webhook/Callback Response

Both APIs send callbacks with the following structure:

```json
{
  "pay_id": "unique-payment-id",
  "status": "completed|failed|pending",
  "amount": "10000",
  "message": "Payment status message",
  "account": "lp-om-gn"
}
```

---

## Payment Status Values

| Status | Description |
|--------|-------------|
| `pending` | Payment initiated, waiting for user action |
| `completed` | Payment successful |
| `success` | Payment successful (alternative) |
| `paid` | Payment successful (alternative) |
| `failed` | Payment failed |
| `cancelled` | Payment cancelled by user |

---

## Best Practices

1. **Always use the correct API version** for your use case
2. **Store credentials securely** in the database
3. **Implement proper error handling** for API calls
4. **Use callbacks/webhooks** for real-time payment updates
5. **Verify payment status** before updating order/invoice status
6. **Log all API requests and responses** for debugging
7. **Handle timeouts gracefully** with retry logic

---

## Testing

### Test API v1 (Invoices)
```bash
curl -X POST https://portal.lengopay.com/api/v1/payments \
  -H "Authorization: Basic YOUR_LICENSE_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "websiteid": "your-website-id",
    "amount": "1000",
    "currency": "GNF"
  }'
```

### Test API v2 (Subscriptions)
```bash
curl -X POST https://portal.lengopay.com/api/v2/payments \
  -H "Authorization: Basic YOUR_LICENSE_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "websiteid": "your-site-id",
    "amount": "5000",
    "currency": "GNF",
    "type_account": "lp-om-gn",
    "account": "224xxxxxxxx"
  }'
```

---

## Troubleshooting

### Common Issues

1. **401 Unauthorized**: Check your license key
2. **400 Bad Request**: Verify all required fields are present
3. **404 Not Found**: Ensure you're using the correct API version (v1 vs v2)
4. **Callback not received**: Verify callback URL is HTTPS and accessible

### Debug Mode

Enable logging in your edge functions:
```typescript
console.log('Payment request:', paymentPayload);
console.log('Lengo Pay response:', responseData);
```

---

## Support

For API documentation and support:
- Official Docs: https://documentation.lengopay.com
- Email: support@lengopay.com
