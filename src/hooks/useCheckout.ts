import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { v4 as uuidv4 } from 'uuid';

export type CheckoutState = 
  | 'idle' 
  | 'creating_order' 
  | 'awaiting_payment' 
  | 'verifying' 
  | 'payment_pending' 
  | 'cancelled' 
  | 'ready_to_start' 
  | 'activating_sprint' 
  | 'success' 
  | 'error';

interface PendingPurchase {
  product_id: string;
  client_request_id: string;
  gateway_order_id: string;
  status: 'pending' | 'verifying';
  created_at: string;
}

const STORAGE_KEY = 'dinocode_pending_purchase';

const POLLING_INTERVALS = [0, 3000, 8000, 15000, 30000]; // 0s, 3s, 8s, 15s, 30s

export function useCheckout() {
  const [state, setState] = useState<CheckoutState>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const pendingPurchaseRef = useRef<PendingPurchase | null>(null);
  const pollingTimeoutsRef = useRef<number[]>([]);

  // Load pending purchase on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as PendingPurchase;
        const ageHours = (Date.now() - new Date(parsed.created_at).getTime()) / (1000 * 60 * 60);
        
        // Expire after 24 hours
        if (ageHours > 24) {
          localStorage.removeItem(STORAGE_KEY);
        } else {
          pendingPurchaseRef.current = parsed;
          if (parsed.status === 'verifying') {
            setState('verifying');
            startPolling(parsed.client_request_id);
          } else {
            setState('payment_pending');
          }
        }
      }
    } catch (e) {
      console.error('Failed to parse pending purchase', e);
    }

    return () => {
      // Clear timeouts on unmount
      pollingTimeoutsRef.current.forEach(clearTimeout);
    };
  }, []);

  const savePendingPurchase = (purchase: PendingPurchase) => {
    pendingPurchaseRef.current = purchase;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(purchase));
  };

  const clearPendingPurchase = () => {
    pendingPurchaseRef.current = null;
    localStorage.removeItem(STORAGE_KEY);
  };

  const startCheckout = async (productId: string) => {
    if (state !== 'idle' && state !== 'cancelled' && state !== 'error') {
      return;
    }

    // Reuse request if we already have a pending one for this product
    let clientRequestId = uuidv4();
    if (pendingPurchaseRef.current && pendingPurchaseRef.current.product_id === productId) {
      clientRequestId = pendingPurchaseRef.current.client_request_id;
    }

    setState('creating_order');
    setErrorMsg(null);

    try {
      const { data, error } = await supabase.functions.invoke('create-order', {
        body: { product_id: productId, client_request_id: clientRequestId }
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to create order');

      savePendingPurchase({
        product_id: productId,
        client_request_id: clientRequestId,
        gateway_order_id: data.gateway_order_id,
        status: 'pending',
        created_at: pendingPurchaseRef.current?.created_at || new Date().toISOString()
      });

      setState('awaiting_payment');
      openRazorpay(data.gateway_order_id, data.amount_paise, data.currency, productId, clientRequestId);

    } catch (err: any) {
      console.error('Checkout error:', err);
      setState('error');
      setErrorMsg(err.message || 'An error occurred during checkout.');
    }
  };

  const openRazorpay = (orderId: string, amount: number, currency: string, productId: string, clientRequestId: string) => {
    if (typeof window === 'undefined' || !(window as any).Razorpay) {
      setState('error');
      setErrorMsg('Razorpay SDK not loaded. Please check your internet connection.');
      return;
    }

    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_mock', // Must be public test key
      amount: amount.toString(),
      currency: currency,
      name: "DinoCode",
      description: "Placement Readiness OS Sprint",
      order_id: orderId,
      handler: function (response: any) {
        // Success callback - do not trust, only trigger polling
        handlePaymentCallback(clientRequestId, productId, orderId);
      },
      modal: {
        ondismiss: function() {
          setState('cancelled');
        }
      },
      prefill: {
        name: "Test User",
        email: "test@example.com"
      },
      theme: {
        color: "#2563EB" // Blue-600
      }
    };

    const rzp = new (window as any).Razorpay(options);
    rzp.on('payment.failed', function (response: any) {
      console.error(response.error);
      setState('error');
      setErrorMsg('Payment failed. Please try again.');
    });
    rzp.open();
  };

  const handlePaymentCallback = (clientRequestId: string, productId: string, gatewayOrderId: string) => {
    setState('verifying');
    savePendingPurchase({
      product_id: productId,
      client_request_id: clientRequestId,
      gateway_order_id: gatewayOrderId,
      status: 'verifying',
      created_at: pendingPurchaseRef.current?.created_at || new Date().toISOString()
    });
    startPolling(clientRequestId);
  };

  const startPolling = (clientRequestId: string) => {
    pollingTimeoutsRef.current.forEach(clearTimeout);
    pollingTimeoutsRef.current = [];

    let hasCompleted = false;

    POLLING_INTERVALS.forEach((delay) => {
      const timeoutId = window.setTimeout(async () => {
        if (hasCompleted) return;

        try {
          const { data, error } = await supabase.rpc('get_purchase_status', {
            p_client_request_id: clientRequestId
          });

          if (error) {
            console.error('Polling error:', error);
            return;
          }

          if (data && data.status === 'paid' && data.entitlement_active) {
            hasCompleted = true;
            pollingTimeoutsRef.current.forEach(clearTimeout);
            setState('ready_to_start');
            clearPendingPurchase();
          }
        } catch (err) {
          console.error('Polling exception:', err);
        }
      }, delay);
      
      pollingTimeoutsRef.current.push(timeoutId);
    });

    // Fallback if polling exhausts
    const finalTimeoutId = window.setTimeout(() => {
      if (!hasCompleted) {
        setState('payment_pending');
      }
    }, POLLING_INTERVALS[POLLING_INTERVALS.length - 1] + 2000);
    
    pollingTimeoutsRef.current.push(finalTimeoutId);
  };

  const checkPaymentStatus = async () => {
    if (!pendingPurchaseRef.current) return;
    
    setState('verifying');
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.rpc('get_purchase_status', {
        p_client_request_id: pendingPurchaseRef.current.client_request_id
      });

      if (error) throw error;
      
      if (data && data.status === 'paid' && data.entitlement_active) {
        setState('ready_to_start');
        clearPendingPurchase();
      } else if (data && (data.status === 'failed' || data.status === 'expired')) {
        setState('error');
        setErrorMsg('Payment failed or expired.');
        clearPendingPurchase();
      } else {
        setState('payment_pending');
      }
    } catch (err: any) {
      setState('payment_pending');
      setErrorMsg(err.message || 'Failed to check status. Try again.');
    }
  };

  const startSprint = async (productId: string) => {
    setState('activating_sprint');
    setErrorMsg(null);

    try {
      const { data, error } = await supabase.rpc('start_purchased_sprint', {
        p_product_id: productId
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to activate sprint');

      setState('success');
    } catch (err: any) {
      console.error('Activation error:', err);
      setState('error');
      setErrorMsg(err.message || 'An error occurred while activating the sprint.');
    }
  };

  const reset = () => {
    setState('idle');
    setErrorMsg(null);
  };

  return {
    state,
    errorMsg,
    startCheckout,
    checkPaymentStatus,
    startSprint,
    reset,
    pendingPurchase: pendingPurchaseRef.current
  };
}
