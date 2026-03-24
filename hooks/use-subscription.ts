import { useEffect, useState, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PRODUCT_SKU = 'stryk_monthly_999';
const SUBSCRIPTION_CACHE_KEY = '@stryk_subscription_active';

const DEV_BYPASS_SUBSCRIPTION = false;

/** Cache subscription status to AsyncStorage for launch-time routing. */
async function cacheSubscriptionStatus(active: boolean) {
  try {
    await AsyncStorage.setItem(
      SUBSCRIPTION_CACHE_KEY,
      JSON.stringify({ active, timestamp: Date.now() }),
    );
  } catch {}
}

/** Read cached subscription status. Returns null if no cache or expired. */
async function getCachedSubscriptionStatus(): Promise<boolean | null> {
  try {
    const raw = await AsyncStorage.getItem(SUBSCRIPTION_CACHE_KEY);
    if (!raw) return null;
    const { active, timestamp } = JSON.parse(raw);
    // Cache valid for 7 days
    if (Date.now() - timestamp > 7 * 24 * 60 * 60 * 1000) return null;
    return active;
  } catch {
    return null;
  }
}

/**
 * Lightweight subscription status hook for the root layout / AuthGate.
 *
 * DOES NOT initialize any native IAP module — only reads cached subscription
 * status from AsyncStorage. Safe to call at app launch.
 */
export function useSubscriptionCache() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (DEV_BYPASS_SUBSCRIPTION) {
      setIsSubscribed(true);
      setLoading(false);
      return;
    }

    if (Platform.OS !== 'ios') {
      setLoading(false);
      return;
    }

    getCachedSubscriptionStatus().then((cached) => {
      if (cached === true) {
        setIsSubscribed(true);
      }
      setLoading(false);
    });
  }, []);

  return { isSubscribed: DEV_BYPASS_SUBSCRIPTION ? true : isSubscribed, loading };
}

/**
 * Full IAP subscription hook — ONLY use on the paywall screen.
 *
 * Uses expo-iap (StoreKit 2) via dynamic import so the native module
 * is never loaded during app launch. Connects on mount, fetches the
 * subscription product, and checks for active subscriptions.
 */
export function useSubscription() {
  const [product, setProduct] = useState<any>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);
  const iapRef = useRef<typeof import('expo-iap') | null>(null);
  const purchaseResolverRef = useRef<{
    resolve: (value: boolean) => void;
    reject: (error: any) => void;
  } | null>(null);

  useEffect(() => {
    if (DEV_BYPASS_SUBSCRIPTION || Platform.OS !== 'ios') {
      setLoading(false);
      return;
    }

    let cancelled = false;
    let purchaseUpdateSub: { remove: () => void } | null = null;
    let purchaseErrorSub: { remove: () => void } | null = null;

    const init = async () => {
      try {
        const iap = await import('expo-iap');
        if (cancelled) return;
        iapRef.current = iap;

        await iap.initConnection();
        if (cancelled) return;

        // Listen for purchase results (StoreKit 2 purchase sheet)
        purchaseUpdateSub = iap.purchaseUpdatedListener(async (purchase) => {
          try {
            await iap.finishTransaction({ purchase });
          } catch (e) {
            console.warn('finishTransaction error:', e);
          }
          setIsSubscribed(true);
          cacheSubscriptionStatus(true);
          purchaseResolverRef.current?.resolve(true);
          purchaseResolverRef.current = null;
        });

        purchaseErrorSub = iap.purchaseErrorListener((error) => {
          purchaseResolverRef.current?.reject(error);
          purchaseResolverRef.current = null;
        });

        // Fetch subscription product info
        const products = await iap.fetchProducts({
          skus: [PRODUCT_SKU],
          type: 'subs',
        });
        if (!cancelled && products && products.length > 0) {
          setProduct(products[0]);
        }

        // Check if the user already has an active subscription
        const hasActive = await iap.hasActiveSubscriptions([PRODUCT_SKU]);
        if (!cancelled) {
          setIsSubscribed(hasActive);
          cacheSubscriptionStatus(hasActive);
        }
      } catch (error) {
        console.warn('expo-iap init error:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    init();

    return () => {
      cancelled = true;
      purchaseUpdateSub?.remove();
      purchaseErrorSub?.remove();
      iapRef.current?.endConnection().catch(() => {});
    };
  }, []);

  const purchase = useCallback(async (): Promise<boolean> => {
    const iap = iapRef.current;
    if (!iap) throw new Error('IAP not initialized');

    return new Promise<boolean>((resolve, reject) => {
      purchaseResolverRef.current = { resolve, reject };

      iap.requestPurchase({
        request: { apple: { sku: PRODUCT_SKU } },
        type: 'subs',
      }).catch((error) => {
        if (purchaseResolverRef.current) {
          purchaseResolverRef.current = null;
          reject(error);
        }
      });
    });
  }, []);

  const restore = useCallback(async (): Promise<boolean> => {
    const iap = iapRef.current;
    if (!iap) throw new Error('IAP not initialized');

    const hasActive = await iap.hasActiveSubscriptions([PRODUCT_SKU]);
    setIsSubscribed(hasActive);
    cacheSubscriptionStatus(hasActive);
    return hasActive;
  }, []);

  return {
    product,
    isSubscribed: DEV_BYPASS_SUBSCRIPTION ? true : isSubscribed,
    loading,
    purchase,
    restore,
  };
}
