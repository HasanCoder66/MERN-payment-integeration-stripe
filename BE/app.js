import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import Stripe from "stripe"
import { getPublicProducts, normalizeCartItems } from "./utils/helper.js"


dotenv.config()
const app = express();


app.use(cors())
app.use(express.json())




const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const PORT = process.env.PORT || 5000;



// routes -->
app.get("/api/products", (req, res) => {
    return res.status(200).json({
        status:true, 
        message : "products milgaye..",
        products : getPublicProducts()
    })
})

app.post(
    "/api/payments/create-checkout-session",
    async (req, res) => {
      try {
        const { items, customerEmail } = req.body;
  
        const normalizedItems = normalizeCartItems(items);

        const amountTotal = normalizedItems.reduce(
          (total, item) =>
            total + item.unitAmount * item.quantity,
          0
        );
  
        console.log(process.env.CLIENT_URL);
  
        const session =
          await stripe.checkout.sessions.create({
            mode: "payment",
  
            line_items: normalizedItems.map((item) => ({
              price_data: {
                currency: item.currency,
  
                product_data: {
                  name: item.name,
                },
  
                unit_amount: item.unitAmount,
              },
  
              quantity: item.quantity,
            })),
  
            customer_email: customerEmail || undefined,
            
            success_url:
              `${process.env.CLIENT_URL}` +
              `/payment/success?session_id={CHECKOUT_SESSION_ID}`,
  
            cancel_url:
              `${process.env.CLIENT_URL}/checkout?cancelled=true`,
  
            metadata: {
              orderId: Date.now(),
            },
  
            payment_intent_data: {
              metadata: {
                orderId: Date.now(),
              },
            },
          });
  
  
        return res.status(201).json({
          success: true,
          checkoutUrl: session.url,
          orderId: Date.now(),
        });
      } catch (error) {
        console.error(
          "Create checkout session error:",
          error
        );
  
        return res.status(400).json({
          success: false,
          message:
            error.message ||
            "Unable to create checkout session",
        });
      }
    }
  );


app.listen(PORT, () => {
   console.log("server is listening on PORT :", PORT);
})