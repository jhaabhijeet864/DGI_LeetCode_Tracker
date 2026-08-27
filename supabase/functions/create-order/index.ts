import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: req.headers.get("Authorization")! },
        },
      }
    );

    // Get auth user
    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Parse strictly product_id and client_request_id
    const body = await req.json();
    const { product_id, client_request_id } = body;

    if (!product_id || !client_request_id) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Check idempotency: does this order already exist?
    const { data: existingOrder, error: checkError } = await supabaseClient
      .from("orders")
      .select("gateway_order_id, status")
      .eq("client_request_id", client_request_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existingOrder) {
      // Return existing order securely
      return new Response(JSON.stringify({
        success: true,
        gateway_order_id: existingOrder.gateway_order_id,
        status: existingOrder.status,
        idempotent: true
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    // 2. Fetch product pricing from DB (Service Role needed to read active products reliably if RLS blocks, but anon key works for active products)
    const { data: product, error: productError } = await supabaseClient
      .from("products")
      .select("price_paise, currency")
      .eq("id", product_id)
      .eq("active", true)
      .single();

    if (productError || !product) {
      return new Response(JSON.stringify({ error: "Product not found or inactive" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Create internal order initially
    // We use service role to bypass RLS since users cannot insert orders directly.
    const supabaseService = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: internalOrder, error: internalOrderError } = await supabaseService
      .from("orders")
      .insert({
        user_id: user.id,
        product_id: product_id,
        client_request_id: client_request_id,
        gateway: "razorpay",
        gateway_order_id: `temp_${crypto.randomUUID()}`, // Temporary placeholder
        amount_paise: product.price_paise,
        currency: product.currency,
        status: "created",
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString() // 30 mins
      })
      .select("id")
      .single();

    if (internalOrderError) {
      console.error(internalOrderError);
      return new Response(JSON.stringify({ error: "Failed to create internal order" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 4. Call Razorpay API
    const razorpayKey = Deno.env.get("RAZORPAY_KEY_ID") ?? "rzp_test_mock";
    const razorpaySecret = Deno.env.get("RAZORPAY_KEY_SECRET") ?? "mock_secret";
    const basicAuth = btoa(`${razorpayKey}:${razorpaySecret}`);

    // Mock response if using mock keys (for local tests before staging)
    let gatewayOrderId = "";
    
    if (razorpayKey === "rzp_test_mock") {
      gatewayOrderId = `order_${crypto.randomUUID().replace(/-/g, '').substring(0, 14)}`;
    } else {
      const razorpayRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${basicAuth}`,
        },
        body: JSON.stringify({
          amount: product.price_paise,
          currency: product.currency,
          receipt: client_request_id, // Tie gateway receipt to our client_request_id
        }),
      });

      if (!razorpayRes.ok) {
        // Mark internal order as failed
        await supabaseService.from("orders").update({ status: "failed" }).eq("id", internalOrder.id);
        const errBody = await razorpayRes.text();
        console.error("Razorpay API Error:", errBody);
        return new Response(JSON.stringify({ error: "Payment gateway error" }), {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const rzpData = await razorpayRes.json();
      gatewayOrderId = rzpData.id;
    }

    // 5. Update internal order to payment_pending
    const { error: updateError } = await supabaseService
      .from("orders")
      .update({
        gateway_order_id: gatewayOrderId,
        status: "payment_pending"
      })
      .eq("id", internalOrder.id);

    if (updateError) {
      console.error(updateError);
      return new Response(JSON.stringify({ error: "Failed to sync order state" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({
      success: true,
      gateway_order_id: gatewayOrderId,
      status: "payment_pending",
      idempotent: false
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  } catch (err: any) {
    console.error("Unexpected error:", err);
    return new Response(JSON.stringify({ error: "Internal Server Error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
