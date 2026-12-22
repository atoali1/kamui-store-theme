/** Placeholder product cards (the rails' own, `06-kamui/rails.scss`): they keep a row's or a grid's size while its products load. */
export function ProductSkeletons({ count = 5 }: { count?: number }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} className="kamui-rail__skeleton" aria-hidden="true">
      <span className="kamui-rail__sk-img" />
      <span className="kamui-rail__sk-line" />
      <span className="kamui-rail__sk-line kamui-rail__sk-line--short" />
      <span className="kamui-rail__sk-btn" />
    </div>
  ));
}
