"use client";

/** Three-step explainer for first-time visitors. */
export default function HowItWorks({ daily, onClose }: { daily: boolean; onClose: () => void }) {
  const period = daily ? "zi" : "rundă";
  return (
    <section className="how" aria-labelledby="how-title">
      <div className="how-head">
        <h2 id="how-title" className="how-title">Cum se joacă</h2>
        <p className="how-lead">
          În fiecare {period}, România votează un județ care iese din joc. Până rămâne unul singur.
        </p>
        <button type="button" className="how-close" onClick={onClose}>
          Am înțeles ✕
        </button>
      </div>
      <ol className="how-steps">
        <li>
          <span className="how-icon" aria-hidden>🗺️</span>
          <b>Alegi un județ</b>
          <span>Apeși pe hartă pe județul pe care l-ai scoate din România.</span>
        </li>
        <li>
          <span className="how-icon" aria-hidden>🗳️</span>
          <b>Votezi să iasă</b>
          <span>Un vot pe {period}, cu un motiv cât mai amuzant. Ceilalți râd la cele mai bune.</span>
        </li>
        <li>
          <span className="how-icon" aria-hidden>🏆</span>
          <b>Ultimul rămas câștigă</b>
          <span>La final de {period}, județul cu cele mai multe voturi devine gri pe hartă.</span>
        </li>
      </ol>
    </section>
  );
}
