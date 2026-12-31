import { FINISH_META, type FinishId, type SizeLabel } from '../data/catalog';

interface StickyBuyBarProps {
  visible: boolean;
  finish: FinishId;
  size: SizeLabel;
  engravingText: string;
  unitPrice: number;
  onAdd: () => void;
}

export default function StickyBuyBar({
  visible,
  finish,
  size,
  engravingText,
  unitPrice,
  onAdd,
}: StickyBuyBarProps) {
  const finishMeta = FINISH_META[finish];
  const cleanEng = engravingText.trim();

  return (
    <div
      className={`sticky-buy-bar${visible ? ' is-visible' : ''}`}
      role="region"
      aria-label="Quick purchase bar"
      aria-hidden={!visible}
    >
      <div className="sticky-buy-info">
        <span
          className="swatch-dot"
          style={{ background: finishMeta.dot }}
          aria-hidden="true"
        />
        <span className="sticky-buy-name">
          {finishMeta.name} · {size}
          {cleanEng ? ` · “${cleanEng.toUpperCase()}”` : ''}
        </span>
      </div>
      <div className="sticky-buy-actions">
        <span className="sticky-buy-price mono">${unitPrice}</span>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          tabIndex={visible ? 0 : -1}
          onClick={onAdd}
        >
          Add to Bag
        </button>
      </div>
    </div>
  );
}
