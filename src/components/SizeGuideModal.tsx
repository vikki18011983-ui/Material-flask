import { useEffect } from 'react';
import { SIZE_OPTIONS, type SizeLabel } from '../data/catalog';

interface SizeGuideModalProps {
  open: boolean;
  selectedSize: SizeLabel;
  onSelectSize: (size: SizeLabel, price: number) => void;
  onClose: () => void;
}

export default function SizeGuideModal({
  open,
  selectedSize,
  onSelectSize,
  onClose,
}: SizeGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="size-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-modal-title"
      >
        <div className="size-modal-header">
          <div>
            <h3 id="size-modal-title" className="size-modal-title">
              Capacity &amp; Fit Guide
            </h3>
            <p className="size-modal-sub">
              Compare exact height, diameter, and daily hydration specs.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close capacity guide"
            onClick={onClose}
          >
            <svg width="18" height="18" viewBox="0 0 256 256" fill="none" aria-hidden="true">
              <line x1="200" y1="56" x2="56" y2="200" stroke="currentColor" strokeWidth="20" strokeLinecap="round" />
              <line x1="200" y1="200" x2="56" y2="56" stroke="currentColor" strokeWidth="20" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="size-silhouette-row" aria-label="Proportional size comparison">
          {SIZE_OPTIONS.map((opt) => {
            const isSelected = opt.size === selectedSize;
            const heightPct = Math.round((opt.heightMm / 295) * 100);
            const widthPct = Math.round((opt.diameterMm / 100) * 68);
            return (
              <button
                key={opt.size}
                type="button"
                className={`size-compare-card${isSelected ? ' is-active' : ''}`}
                onClick={() => {
                  onSelectSize(opt.size, opt.price);
                  onClose();
                }}
              >
                <div className="silhouette-stage">
                  <div
                    className="silhouette-bottle"
                    style={{ height: `${heightPct}%`, width: `${widthPct}px` }}
                    aria-hidden="true"
                  >
                    <span className="silhouette-cap" />
                    <span className="silhouette-neck" />
                    <span className="silhouette-body">
                      <span className="silhouette-ml">{opt.size}</span>
                    </span>
                  </div>
                </div>
                <div className="compare-meta">
                  <span className="compare-price">${opt.price}</span>
                  <span className="compare-best">{opt.bestFor}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="size-table-wrap">
          <table className="size-table">
            <thead>
              <tr>
                <th>Specification</th>
                {SIZE_OPTIONS.map((opt) => (
                  <th
                    key={opt.size}
                    className={opt.size === selectedSize ? 'is-col-active' : ''}
                  >
                    {opt.size}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Height</td>
                {SIZE_OPTIONS.map((opt) => (
                  <td key={opt.size} className={opt.size === selectedSize ? 'is-col-active' : ''}>
                    {opt.heightMm} mm
                  </td>
                ))}
              </tr>
              <tr>
                <td>Diameter</td>
                {SIZE_OPTIONS.map((opt) => (
                  <td key={opt.size} className={opt.size === selectedSize ? 'is-col-active' : ''}>
                    {opt.diameterMm} mm
                  </td>
                ))}
              </tr>
              <tr>
                <td>Empty weight</td>
                {SIZE_OPTIONS.map((opt) => (
                  <td key={opt.size} className={opt.size === selectedSize ? 'is-col-active' : ''}>
                    {opt.weightG} g
                  </td>
                ))}
              </tr>
              <tr>
                <td>Car cup holder</td>
                {SIZE_OPTIONS.map((opt) => (
                  <td key={opt.size} className={opt.size === selectedSize ? 'is-col-active' : ''}>
                    {opt.cupHolder ? 'Fits standard' : 'Pack pocket'}
                  </td>
                ))}
              </tr>
              <tr>
                <td>Daily 2.3 L goal</td>
                {SIZE_OPTIONS.map((opt) => (
                  <td key={opt.size} className={opt.size === selectedSize ? 'is-col-active' : ''}>
                    ~{opt.dailyFills} fills
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
