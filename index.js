import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import puppeteer from "puppeteer";
import axios from "axios";

dotenv.config({ path: "./api.env" });

const app = express();
app.use(bodyParser.json());

const SHOPIFY_URL = `https://${process.env.SHOPIFY_STORE}/admin/api/2024-04/orders.json`;
const SHOPIFY_TOKEN = process.env.SHOPIFY_TOKEN;

// 🔹 Endpoint Google Sheets will call
app.post("/create-dx", async (req, res) => {
  const { orderNumber, boxCount, mode } = req.body;

  try {
    // 1️⃣ Get order details from Shopify
    const order = await fetchShopifyOrder(orderNumber);
    if (!order) return res.status(404).send("Order not found in Shopify");

    // 2️⃣ Run Puppeteer automation
    const result = await createDXDelivery(order, boxCount, mode);

    res.send({ success: true, result });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).send("DX Automation Failed");
  }
});

async function fetchShopifyOrder(orderNumber) {
  try {
    const response = await axios.get(`${SHOPIFY_URL}?name=${orderNumber}`, {
      headers: { "X-Shopify-Access-Token": SHOPIFY_TOKEN },
    });
    const orders = response.data.orders;
    return orders.length > 0 ? orders[0] : null;
  } catch (err) {
    console.error("Shopify Fetch Error:", err.message);
    return null;
  }
}

async function createDXDelivery(order, boxCount, mode) {
  const browser = await puppeteer.launch({
    headless: "new", // can toggle later
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });

  const page = await browser.newPage();
  await page.goto(process.env.DX_LOGIN_URL, { waitUntil: "networkidle2" });

  // 🔐 Login with 3 fields: username, password, account code
await page.type("#username", process.env.DX_EMAIL);
await page.type("#password", process.env.DX_PASSWORD);
await page.type("#accountCode", process.env.DX_ACCOUNT);  // assuming ID is 'accountCode'
await page.click('button[type="submit"]');

  // 🧾 Go to create delivery
  await page.goto(process.env.DX_CREATE_URL, { waitUntil: "networkidle2" });

  // TODO: fill form fields (address, contact, etc.)
  // placeholder for full automation logic
  console.log(`✅ DX page opened for order ${order.name}`);

  await browser.close();
  return `DX form opened for ${order.name} with ${boxCount} box(es)`;
}

app.listen(3000, () => console.log("🚀 DX Automation Bot running on port 3000"));