import { useState } from 'react';
import {
  FAQ_ITEMS,
  FIELD_REVIEWS,
  FINISH_META,
  type ReviewCategory,
} from '../data/catalog';

const REVIEW_FILTERS: { id: ReviewCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'trail', label: 'Trail' },
  { id: 'commute', label: 'Commute' },
  { id: 'alpine', label: 'Alpine Cold' },
];

export default function FieldNotesSection() {
  const [category, setCategory] = useState<ReviewCategory>('all');
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  const visibleReviews =
    category === 'all'
      ? FIELD_REVIEWS
      : FIELD_REVIEWS.filter((r) => r.category === category);

  return (
    <section id="reviews" className="field-section">
      <div className="container">
        <div className="field-top">
          <div>
            <h2 className="section-title">Field tested.</h2>
            <p className="section-sub">
              4.9 / 5 average across 1,420 hikers, climbers, and daily commuters.
            </p>
          </div>

          <div
            className="filter-pill-row"
            role="tablist"
            aria-label="Filter field reviews"
          >
            {REVIEW_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={category === f.id}
                className={`filter-pill${category === f.id ? ' is-active' : ''}`}
                onClick={() => setCategory(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="reviews-grid">
          {visibleReviews.map((review) => {
            const finishMeta = FINISH_META[review.verifiedFinish];
            return (
              <article key={review.id} className="review-card">
                <div className="review-head">
                  <div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <svg
                        key={idx}
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M12 2.5l2.85 5.77 6.37.93-4.61 4.49 1.09 6.34L12 17.04l-5.7 2.99 1.09-6.34-4.61-4.49 6.37-.93L12 2.5z" />
                      </svg>
                    ))}
                  </div>
                  <span className="review-date">{review.date}</span>
                </div>

                <p className="review-quote">“{review.quote}”</p>

                <div className="review-footer">
                  <div>
                    <div className="review-author">{review.author}</div>
                    <div className="review-loc">{review.location}</div>
                  </div>
                  <span className="review-badge">
                    <span
                      className="swatch-dot"
                      style={{ background: finishMeta.dot }}
                      aria-hidden="true"
                    />
                    {review.verifiedSize}
                  </span>
                </div>
              </article>
            );
          })}
        </div>

        <div className="faq-grid">
          <div className="faq-intro">
            <h3 className="faq-heading">Details &amp; Care</h3>
            <p className="faq-sub">
              Everything you need to know about lids, cleaning, engraving, and
              lifetime coverage.
            </p>
          </div>

          <div className="faq-list">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div
                  key={item.id}
                  className={`faq-item${isOpen ? ' is-open' : ''}`}
                >
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    aria-controls={`${item.id}-panel`}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                  >
                    <span>{item.q}</span>
                    <span className="faq-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        <line
                          className="faq-plus-vert"
                          x1="12"
                          y1="5"
                          x2="12"
                          y2="19"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </button>
                  <div
                    id={`${item.id}-panel`}
                    className="faq-panel"
                    hidden={!isOpen}
                  >
                    <p className="faq-answer">{item.a}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
