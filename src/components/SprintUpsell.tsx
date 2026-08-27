import React from 'react';
import { useCheckout } from '../hooks/useCheckout';
import { useActiveSprintProduct, useEntitlement, useActivePlans } from '../hooks/useDailyPlan';

import { useScript } from '../hooks/useScript';

interface SprintUpsellProps {
  productId: string; // e.g. 'oa_rescue_7d'
  entitlementKey: string; // e.g. 'oa_rescue_7d'
}

export function SprintUpsell({ productId, entitlementKey }: SprintUpsellProps) {
  useScript('https://checkout.razorpay.com/v1/checkout.js');
  
  const { data: product, isLoading: productLoading } = useActiveSprintProduct(productId);
  const { data: entitlement, isLoading: entitlementLoading } = useEntitlement(entitlementKey);
  const { data: activePlans, isLoading: plansLoading } = useActivePlans();
  
  const { 
    state: checkoutState, 
    errorMsg, 
    startCheckout, 
    checkPaymentStatus, 
    startSprint,
    pendingPurchase
  } = useCheckout();

  if (productLoading || entitlementLoading || plansLoading) {
    return <div style={{ padding: '1rem', border: '1px solid #eaeaea', borderRadius: '8px', opacity: 0.7 }}>Loading Sprint details...</div>;
  }

  // If product doesn't exist or is inactive, don't render upsell
  if (!product) {
    return (
      <div style={{ padding: '1rem', border: '1px solid #ffcc00', borderRadius: '8px', backgroundColor: '#fff9e6' }}>
        <strong>Sprint Unavailable</strong>
        <p style={{ margin: '0.5rem 0 0' }}>The requested sprint is currently unavailable for purchase.</p>
      </div>
    );
  }

  const hasEntitlement = !!entitlement;
  const isEntitlementExpired = hasEntitlement && new Date(entitlement.ends_at) < new Date();
  
  const activePaidPlan = activePlans?.find(p => p.plan_kind === 'paid' && p.product_id === product.id);
  const hasActivePaidPlan = !!activePaidPlan;

  // Render logic based on constraints:

  // 1. Expired Entitlement
  if (isEntitlementExpired) {
    return (
      <div style={{ padding: '1.5rem', border: '1px solid #ff4d4f', borderRadius: '8px', backgroundColor: '#fff1f0', color: '#cf1322' }}>
        <strong>Sprint access has ended</strong>
        <p style={{ margin: '0.5rem 0 0' }}>Your access to {product.name} has expired.</p>
      </div>
    );
  }

  // 2. Active Entitlement AND Active Paid Plan
  if (hasEntitlement && hasActivePaidPlan) {
    return (
      <div style={{ padding: '1rem', border: '1px solid #52c41a', borderRadius: '8px', backgroundColor: '#f6ffed', color: '#389e0d' }}>
        <strong>{product.name} is Active</strong>
        <p style={{ margin: '0.5rem 0 0' }}>Keep up the great work. Check your Daily Tasks for today's sprint problems!</p>
      </div>
    );
  }

  // 3. Active Entitlement but NO Active Paid Plan
  if (hasEntitlement && !hasActivePaidPlan) {
    return (
      <div style={{ padding: '1.5rem', border: '1px solid #1890ff', borderRadius: '8px', backgroundColor: '#e6f7ff' }}>
        <h3 style={{ margin: '0 0 0.5rem', color: '#0050b3' }}>You own {product.name}</h3>
        <p style={{ margin: '0 0 1rem', color: '#096dd9' }}>You have successfully purchased this sprint, but it hasn't started yet. Ready to commit to 7 days of intense practice?</p>
        
        {checkoutState === 'error' && <p style={{ color: 'red' }}>{errorMsg}</p>}
        
        <button 
          onClick={() => startSprint(product.id)}
          disabled={checkoutState === 'activating_sprint'}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: '#1890ff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: checkoutState === 'activating_sprint' ? 'not-allowed' : 'pointer',
            fontWeight: 'bold'
          }}
        >
          {checkoutState === 'activating_sprint' ? 'Activating...' : 'Start My Sprint'}
        </button>
      </div>
    );
  }

  // 4. No Active Entitlement and No Active Paid Plan (Upsell State)
  const priceDisplay = new Intl.NumberFormat('en-IN', { style: 'currency', currency: product.currency, maximumFractionDigits: 0 }).format(product.price_paise / 100);

  return (
    <div style={{ padding: '2rem', border: '2px solid #2563EB', borderRadius: '12px', backgroundColor: '#F8FAFC', position: 'relative' }}>
      <div style={{ position: 'absolute', top: '-12px', left: '16px', background: '#2563EB', color: 'white', padding: '2px 12px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold' }}>
        PRO FEATURE
      </div>
      
      <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.5rem', color: '#1E293B' }}>{product.name}</h2>
      <p style={{ margin: '0 0 1.5rem', color: '#475569' }}>
        Get interview-ready in {product.duration_days} days. Includes daily curated problems, timed challenges, and spaced-repetition revision.
      </p>

      {errorMsg && (
        <div style={{ padding: '0.5rem', marginBottom: '1rem', backgroundColor: '#fee2e2', color: '#b91c1c', borderRadius: '4px' }}>
          {errorMsg}
        </div>
      )}

      {checkoutState === 'payment_pending' && (
        <div style={{ padding: '1rem', marginBottom: '1rem', backgroundColor: '#fffbeb', color: '#b45309', borderRadius: '4px' }}>
          <p style={{ margin: '0 0 0.5rem' }}>We are confirming your payment with the gateway. This sometimes takes a few moments.</p>
          <button 
            onClick={checkPaymentStatus}
            style={{ padding: '0.5rem 1rem', background: '#d97706', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            Check Payment Status
          </button>
        </div>
      )}

      {(checkoutState === 'idle' || checkoutState === 'cancelled' || checkoutState === 'error') ? (
        <button 
          onClick={() => startCheckout(product.id)}
          style={{
            padding: '1rem 2rem',
            backgroundColor: '#2563EB',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '1.1rem',
            cursor: 'pointer',
            fontWeight: 'bold',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
          }}
        >
          Buy Now - {priceDisplay}
        </button>
      ) : (
        <div style={{ padding: '1rem', background: '#e2e8f0', color: '#334155', borderRadius: '8px', display: 'inline-block', fontWeight: 'bold' }}>
          {checkoutState === 'creating_order' && 'Preparing secure checkout...'}
          {checkoutState === 'awaiting_payment' && 'Complete your payment securely...'}
          {checkoutState === 'verifying' && 'Verifying your payment...'}
        </div>
      )}
      
      {pendingPurchase && checkoutState === 'idle' && (
         <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#64748b' }}>
           You have a pending checkout from earlier.
         </div>
      )}
    </div>
  );
}
