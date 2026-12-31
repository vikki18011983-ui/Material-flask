import { useState } from 'react';
import {
  ACCESSORIES,
  FREE_SHIPPING_THRESHOLD,
  PROMO_CODES,
  type AccessoryId,
  type BagItem,
} from '../data/catalog';

interface BagDrawerProps {
  open: boolean;
  bag: BagItem[];
  promoCode: string | null;
  checkedOut: boolean;
  orderNumber: string | null;
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onAddAccessory: (id: AccessoryId) => void;
  onApplyPromo: (code: string | null) => void;
  onCheckout: () => void;
}

export default function BagDrawer({
  open,
  bag,
  promoCode,
  checkedOut,
  orderNumber,
  onClose,
  onUpdateQty,
  onAddAccessory,
  onApplyPromo,
  onCheckout,
}: BagDrawerProps) {
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);

  const subtotal = bag.reduce((sum, item) => sum + item.price * item.qty, 0);

  const activePromo = promoCode ? PROMO_CODES[promoCode] : null;
  const promoValid =
    activePromo !== null && subtotal >= activePromo.minSpend && subtotal > 0;
  const discount = promoValid && activePromo
    ? activePromo.type === 'percent'
      ? Math.round((subtotal * activePromo.value) / 100)
      : Math.min(subtotal, activePromo.value)
    : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const qualifiesFreeShip = afterDiscount >= FREE_SHIPPING_THRESHOLD;
  const shippingCost = bag.length === 0 || qualifiesFreeShip ? 0 : 7;
  const finalTotal = afterDiscount + shippingCost;
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - afterDiscount);
  const shipProgressPct = Math.min(
    100,
    Math.round((afterDiscount / FREE_SHIPPING_THRESHOLD) * 100)
  );

  const missingAccessories = ACCESSORIES.filter(
    (acc) => !bag.some((item) => item.kind === 'accessory' && item.accessoryId === acc.id)
  ).slice(0, 2);

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    const rule = PROMO_CODES[code];
    if (!rule) {
      setPromoError('Try ALPINE10 or TRAIL15');
      return;
    }
    if (subtotal < rule.minSpend) {
      setPromoError(`Requires $${rule.minSpend}+ subtotal`);
      return;
    }
    setPromoError(null);
    setPromoInput('');
    onApplyPromo(code);
  };

  return (
    <>
      <div
        className="drawer-backdrop"
        id="drawer-backdrop"
        hidden={!open}
        onClick={onClose}
      />
      <aside
        className="bag-drawer"
        id="bag-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        hidden={!open}
      >
        <div className="drawer-header">
          <h2 id="drawer-title" className="drawer-title">
            {checkedOut ? 'Order Confirmed' : 'Bag'}
          </h2>
          <button
            type="button"
            className="icon-btn"
            id="drawer-close"
            aria-label="Close bag"
            onClick={onClose}
          >
            <svg width="19" height="19" viewBox="0 0 256 256" fill="none" aria-hidden="true">
              <line x1="200" y1="56" x2="56" y2="200" stroke="currentColor" strokeWidth="20" strokeLinecap="round" />
              <line x1="200" y1="200" x2="56" y2="56" stroke="currentColor" strokeWidth="20" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {!checkedOut && bag.length > 0 && (
          <div className="shipping-bar-wrap">
            <p className="shipping-bar-text">
              {qualifiesFreeShip
                ? 'Express shipping unlocked — free.'
                : `Add $${remainingForFreeShip} more for free express shipping.`}
            </p>
            <div className="shipping-track" aria-hidden="true">
              <div
                className="shipping-fill"
                style={{ width: `${shipProgressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="drawer-body" id="drawer-body">
          {checkedOut ? (
            <div className="receipt-view">
              <div className="receipt-check" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <polyline
                    points="20 6 9 17 4 12"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="receipt-title">Packed for the trail.</h3>
              <p className="receipt-meta">
                Order <span className="mono">{orderNumber}</span> · Ships within 24 hours
              </p>
              <div className="receipt-card">
                <div className="receipt-row">
                  <span>Items</span>
                  <span>{bag.reduce((s, i) => s + i.qty, 0)}</span>
                </div>
                <div className="receipt-row">
                  <span>Total paid</span>
                  <span className="mono">${finalTotal}</span>
                </div>
              </div>
              <p className="receipt-note">
                This is a demo checkout — no payment was processed.
              </p>
            </div>
          ) : (
            <>
              <div className="drawer-empty" id="drawer-empty" hidden={bag.length > 0}>
                <p>Your bag is empty.</p>
                <a
                  href="#order"
                  className="btn btn-primary btn-sm"
                  id="drawer-empty-cta"
                  onClick={onClose}
                >
                  Select Flask
                </a>
              </div>

              <div className="drawer-items" id="drawer-items" hidden={bag.length === 0}>
                {bag.map((item) => (
                  <div key={item.id} className="bag-item">
                    {item.kind === 'flask' ? (
                      <img
                        src="https://www.gstatic.com/aistudio/starter-apps/flask-applet/flask-order-cutout.webp"
                        alt={item.name}
                        className="bag-item-thumb"
                        data-finish={item.finish}
                      />
                    ) : (
                      <div className="bag-item-acc-thumb" aria-hidden="true">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                          {item.accessoryId === 'carabiner' && (
                            <rect x="6" y="3" width="12" height="18" rx="6" stroke="currentColor" strokeWidth="1.8" />
                          )}
                          {item.accessoryId === 'boot' && (
                            <path d="M6 9h12v8a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V9z" stroke="currentColor" strokeWidth="1.8" />
                          )}
                          {item.accessoryId === 'straw-lid' && (
                            <>
                              <path d="M6 12h12v5H6z" stroke="currentColor" strokeWidth="1.8" />
                              <path d="M12 12V6l4-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                            </>
                          )}
                        </svg>
                      </div>
                    )}

                    <div className="bag-item-info">
                      <div className="bag-item-row">
                        <div className="bag-item-name">{item.name}</div>
                        <div className="bag-item-line-price">${item.price * item.qty}</div>
                      </div>
                      <div className="bag-item-meta">{item.meta}</div>
                      {item.engravingText && (
                        <div className="bag-engraving-pill">
                          Etched: “{item.engravingText}”
                        </div>
                      )}
                      <div className="bag-qty-row">
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Decrease ${item.name} quantity`}
                          onClick={() => onUpdateQty(item.id, -1)}
                        >
                          -
                        </button>
                        <span className="bag-qty">{item.qty}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Increase ${item.name} quantity`}
                          onClick={() => onUpdateQty(item.id, 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {missingAccessories.length > 0 && (
                  <div className="drawer-upsell">
                    <div className="drawer-upsell-label">Complete your kit</div>
                    <div className="drawer-upsell-list">
                      {missingAccessories.map((acc) => (
                        <div key={acc.id} className="upsell-row">
                          <div>
                            <div className="upsell-name">{acc.name}</div>
                            <div className="upsell-price">${acc.price}</div>
                          </div>
                          <button
                            type="button"
                            className="upsell-add-btn"
                            onClick={() => onAddAccessory(acc.id)}
                          >
                            + Add
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="promo-box">
                  {promoCode && promoValid ? (
                    <div className="promo-applied">
                      <span>
                        <strong>{promoCode}</strong> · {PROMO_CODES[promoCode].label}
                      </span>
                      <button
                        type="button"
                        className="promo-remove"
                        onClick={() => onApplyPromo(null)}
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <form className="promo-form" onSubmit={handlePromoSubmit}>
                      <input
                        type="text"
                        className="promo-input"
                        placeholder="Promo code (e.g. ALPINE10)"
                        value={promoInput}
                        onChange={(e) => {
                          setPromoInput(e.target.value);
                          if (promoError) setPromoError(null);
                        }}
                        aria-label="Promo code"
                      />
                      <button type="submit" className="promo-apply-btn">
                        Apply
                      </button>
                    </form>
                  )}
                  {promoError && <p className="promo-error">{promoError}</p>}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="drawer-footer" id="drawer-footer" hidden={bag.length === 0 || checkedOut}>
          <div className="drawer-breakdown">
            <div className="drawer-sub-row">
              <span>Subtotal</span>
              <span className="mono">${subtotal}</span>
            </div>
            {discount > 0 && (
              <div className="drawer-sub-row is-discount">
                <span>Discount ({promoCode})</span>
                <span className="mono">-${discount}</span>
              </div>
            )}
            <div className="drawer-sub-row">
              <span>Shipping</span>
              <span className="mono">{shippingCost === 0 ? 'Free' : `$${shippingCost}`}</span>
            </div>
          </div>
          <div className="drawer-total-row">
            <span>Total</span>
            <span className="drawer-total" id="drawer-total">
              ${finalTotal}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-full"
            id="checkout-btn"
            onClick={onCheckout}
          >
            Checkout · ${finalTotal}
          </button>
        </div>
      </aside>
    </>
  );
}
