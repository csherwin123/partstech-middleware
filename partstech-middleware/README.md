# PartsTech Middleware for Vapi AI

This Node.js middleware allows your Vapi AI agent to:

- Lookup parts pricing and availability from PartsTech
- Negotiate prices down to a minimum threshold
- Return JSON compatible with Vapi draft_order_update tool

## Setup

1. Install dependencies:
   ```
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your credentials.

3. Run locally:
   ```
   node index.js
   ```

4. Test with curl or Postman:
   ```
   curl -X POST http://localhost:10000/partstech_lookup    -H "Content-Type: application/json"    -d '{"part_number":"PS900340HC","customer_target_price":44}'
   ```

5. Deploy to Render or any Node.js cloud service.