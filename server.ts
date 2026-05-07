import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.post("/api/create-razorpay-order", async (req, res) => {
    const { amount, currency = "INR" } = req.body;
    console.log(`[Razorpay] Creating order for amount: ${amount} ${currency}`);
    
    const key_id = process.env.VITE_RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;

    if (!key_id || !key_secret) {
      console.error("[Razorpay] Keys missing in environment");
      return res.status(500).json({ error: "Razorpay keys not configured in Settings" });
    }

    try {
      const Razorpay = (await import("razorpay")).default;
      const razorpay = new Razorpay({
        key_id,
        key_secret,
      });

      const options = {
        amount: Math.round(amount * 100), // amount in the smallest currency unit
        currency,
        receipt: `receipt_${Date.now()}`,
      };

      const order = await razorpay.orders.create(options);
      res.json(order);
    } catch (error) {
      console.error("Razorpay order creation error:", error);
      res.status(500).json({ error: "Failed to create Razorpay order" });
    }
  });

  app.post("/api/send-order-confirmation", async (req, res) => {
    const { email, orderId, total, items } = req.body;
    console.log(`[Resend] Attempting to send confirmation to: ${email}`);
    const resendApiKey = process.env.RESEND_API_KEY;

    if (!resendApiKey) {
      console.warn("RESEND_API_KEY not configured. Email will not be sent.");
      return res.status(200).json({ success: false, message: "Resend not configured" });
    }

    try {
      const { Resend } = await import("resend");
      const resend = new Resend(resendApiKey);

      const itemsHtml = items.map((item: any) => `<li>${item.name} (x${item.qty}) - ₹${item.price}</li>`).join("");
      const displayOrderId = orderId ? orderId.toString() : "N/A";
      const subjectId = orderId ? displayOrderId.slice(-6).toUpperCase() : "ORDER";

      const { data, error } = await resend.emails.send({
        from: "Wings Studio <onboarding@resend.dev>",
        to: [email],
        subject: `Order Confirmation - #${subjectId}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #000; color: #fff; padding: 40px; border-radius: 20px;">
            <h1 style="color: #e11d48; margin-bottom: 20px;">WINGS STUDIO</h1>
            <p>Thank you for your order!</p>
            <p><strong>Order ID:</strong> ${displayOrderId}</p>
            <p><strong>Total Amount:</strong> ₹${total}</p>
            <hr style="border: 1px solid #333; margin: 20px 0;">
            <h3>Items:</h3>
            <ul>${itemsHtml}</ul>
            <p style="margin-top: 40px; font-size: 12px; color: #666;">This is an automated confirmation. No further action is required.</p>
            <p style="font-size: 10px; color: #444;">Note: If you are using a Resend testing key, this email can only be sent to the registered Resend account email.</p>
          </div>
        `,
      });

      if (error) {
        throw error;
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error("Email sending error:", error);
      res.status(500).json({ error: "Failed to send email" });
    }
  });

  app.post("/api/contact", (req, res) => {
    const { name, email, message } = req.body;
    console.log("Contact form submission:", { name, email, message });
    res.json({ 
      success: true, 
      message: "Message received successfully",
      receivedData: { name, email }
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log("[Development] Setting up Vite middleware...");
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    console.log(`[Production] Serving static files from: ${distPath}`);
    
    // Serve static assets with long-term caching
    app.use(express.static(distPath, { index: false }));

    // Fallback for SPA routing: serve index.html for all non-API routes
    app.get("*", (req, res) => {
      const indexPath = path.join(distPath, "index.html");
      res.sendFile(indexPath, (err) => {
        if (err) {
          console.error(`[Production] Error sending index.html from ${indexPath}:`, err);
          res.status(500).send("Application shell not found. It's possible the build hasn't completed or the paths are misconfigured.");
        }
      });
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
