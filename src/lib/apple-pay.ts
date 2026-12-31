"use client";

import { useSyncExternalStore } from "react";

const none = () => () => {};

/** Browsers offer this only on Apple devices that can pay with Apple Pay. */
function supported() {
  try {
    return (window as { ApplePaySession?: { canMakePayments?: () => boolean } }).ApplePaySession?.canMakePayments?.() === true;
  } catch {
    return false;
  }
}

/** Whether this device can pay with Apple Pay, so it's never offered where it can't be used. */
export const useApplePay = () => useSyncExternalStore(none, supported, () => false);
