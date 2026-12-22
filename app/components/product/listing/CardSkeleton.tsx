/** A product card without its product. The real card's classes give it the real card's size. */
export function CardSkeleton({ row = false }: { row?: boolean }) {
  return (
    <div
      className={`s-product-card-entry s-product-card-${row ? 'horizontal' : 'vertical'} kamui-card-skeleton`}
      aria-hidden="true"
    >
      <div className="s-product-card-image">
        <span className="kamui-card-skeleton__picture" />
      </div>
      <div className="s-product-card-content">
        <div className="s-product-card-content-main">
          <span className="kamui-sk" style={{ width: '88%' }} />
          <span className="kamui-sk" style={{ width: '56%' }} />
        </div>
        <span className="kamui-sk" style={{ width: '42%', height: '1.3rem' }} />
        <span className="kamui-sk" style={{ height: 44, borderRadius: 999 }} />
      </div>
    </div>
  );
}

export function CardSkeletons({ row = false }: { row?: boolean }) {
  return (
    <div
      className={`s-products-list-wrapper s-products-list-${row ? 'horizontal' : 'vertical'}-cards`}
    >
      {Array.from({ length: 12 }, (_, index) => (
        <CardSkeleton key={index} row={row} />
      ))}
    </div>
  );
}
