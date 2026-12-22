/** Placeholder with the cart page's own shape, so nothing moves when the cart arrives. */
export function CartSkeleton() {
  return (
    <div className="container cart-page cart-skeleton" aria-busy="true">
      <div className="cart-skeleton__breadcrumb" />
      <div className="cart-page__layout">
        <div className="cart-page__items">
          {[0, 1].map((row) => (
            <div className="cart-item" key={row}>
              <div className="cart-item__row">
                <span className="cart-item__picture" />
                <div className="cart-item__info">
                  <span className="cart-skeleton__line" />
                  <span className="cart-skeleton__line is-short" />
                </div>
                <div className="cart-item__controls">
                  <span className="cart-skeleton__pill" />
                  <span className="cart-skeleton__line is-short" />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="cart-page__side">
          <div className="cart-card cart-summary">
            <span className="cart-skeleton__line" />
            <span className="cart-skeleton__pill is-wide" />
          </div>
        </div>
      </div>
    </div>
  );
}
