require('dotenv').config();
const express = require('express');
const axios = require('axios');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
app.use(bodyParser.json());
app.use(cors());

const PARTSTECH_BASE = process.env.PARTSTECH_API_URL;
const USERNAME = process.env.PARTSTECH_USERNAME;
const PASSWORD = process.env.PARTSTECH_PASSWORD;

async function getAccessToken() {
  const response = await axios.post(`${PARTSTECH_BASE}/oauth/access`, {
    accessType: "user",
    credentials: {
      partner: {
        id: process.env.PARTNER_ID,
        city: process.env.PARTNER_CITY,
        state: process.env.PARTNER_STATE,
        zipCode: process.env.PARTNER_ZIP,
        country: process.env.PARTNER_COUNTRY
      },
      userName: USERNAME,
      password: PASSWORD
    }
  });
  return response.data.accessToken;
}

function negotiatePrice(standardPrice, minimumPrice, customerTarget) {
  let offer = standardPrice;
  if (
    customerTarget &&
    customerTarget < standardPrice &&
    customerTarget >= minimumPrice
  ) {
    const step = (standardPrice - minimumPrice) / 2;
    offer = Math.max(minimumPrice, standardPrice - step);
  }
  return offer;
}

app.post('/partstech_lookup', async (req, res) => {
  const { part_number, customer_target_price } = req.body;
  if (!part_number) {
    return res.status(400).json({ error: 'Missing part_number' });
  }

  try {
    const token = await getAccessToken();

    const availabilityPayload = {
      orderItems: [
        {
          partId: part_number,
          quantity: 1
        }
      ]
    };

    const priceResponse = await axios.post(
      `${PARTSTECH_BASE}/punchout/cart/custom/availability`,
      availabilityPayload,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const firstItem = priceResponse.data.orders?.[0]?.parts?.[0] || {};

    const standard_price = firstItem.price?.list ?? 0;
    const minimum_price = firstItem.price?.cost ?? 0;
    const availability = firstItem.availability ?? "Unknown";

    const ai_offer_price = negotiatePrice(
      standard_price,
      minimum_price,
      customer_target_price
    );

    res.json({
      part_number,
      description: firstItem.partName || "Part",
      standard_price,
      minimum_price,
      availability,
      ai_offer_price,
      status: "ready_for_review"
    });

  } catch (err) {
    console.error("PartsTech error:", err.message);
    res.status(500).json({ error: 'Failed to fetch part info' });
  }
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => {
  console.log(`Middleware running on port ${PORT}`);
});