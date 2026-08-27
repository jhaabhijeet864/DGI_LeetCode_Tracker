import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-razorpay-signature",
};

// Constant-time string comparison to prevent timing attacks
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 1. Read the raw body as text for signature verification
    const rawBody = await req.text();
    const razorpaySignature = req.headers.get("x-razorpay-signature");
    
    if (!razorpaySignature) {
      return new Response(JSON.stringify({ error: "Missing signature" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const webhookSecret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET") ?? "mock_webhook_secret";

    // 2. Compute HMAC SHA256 of the raw body
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(webhookSecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const signatureBuffer = await crypto.subtle.sign("HMAC", key, enc.encode(rawBody));
    const expectedSignature = Array.from(new Uint8Array(signatureBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    // 3. Constant-time comparison
    if (!timingSafeEqual(expectedSignature, razorpaySignature)) {
      console.error("Signature mismatch");
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 4. Safely parse JSON after verification
    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch (e) {
      return new Response(JSON.stringify({ error: "Invalid JSON" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 5. Validate event type
    const eventType = payload.event;
    if (eventType !== "payment.captured") {
      // Return 200 for unsupported events to acknowledge receipt without processing
      console.log(`Ignored event: ${eventType}`);
      return new Response(JSON.stringify({ success: true, ignored: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 6. Extract sanitized fields from payment payload
    const paymentEntity = payload.payload?.payment?.entity;
    if (!paymentEntity) {
      return new Response(JSON.stringify({ error: "Malformed payload" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const gatewayOrderId = paymentEntity.order_id;
    const gatewayPaymentId = paymentEntity.id;
    const amountPaise = paymentEntity.amount;
    const currency = paymentEntity.currency;
    const gatewayEventId = req.headers.get("x-razorpay-event-id") || payload.id; // Or a UUID you generate if not present

    if (!gatewayOrderId || !gatewayPaymentId || !amountPaise || !currency || !gatewayEventId) {
       return new Response(JSON.stringify({ error: "Missing payload fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 7. Call atomic RPC as service_role
    const supabaseService = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: rpcResult, error: rpcError } = await supabaseService.rpc(
      "process_payment_webhook_atomic",
      {
        p_event_type: eventType,
        p_gateway_order_id: gatewayOrderId,
        p_gateway_payment_id: gatewayPaymentId,
        p_amount_paise: amountPaise,
        p_currency: currency,
        p_gateway_event_id: gatewayEventId,
        p_payload: payload
      }
    );

    if (rpcError) {
      console.error("RPC Error:", rpcError);
      // We return 500 so Razorpay retries if it's a transient DB error.
      // But if it's an intentional exception (amount mismatch), we shouldn't necessarily retry.
      // For now, let's return 400 if it's a validation exception.
      const status = rpcError.message.includes("mismatch") || rpcError.message.includes("Order not found") ? 400 : 500;
      return new Response(JSON.stringify({ error: rpcError.message }), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify(rpcResult), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err: any) {
    console.error("Unexpected error:", err);
    return new Response(JSON.stringify({ error: "Internal Server Error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
