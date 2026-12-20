// Wide content (tables) that scrolls sideways on small screens. It is focusable and labelled so
// keyboard users can scroll it too.
export default function ScrollRegion({ label, children }) {
  return <div className="oldleaf-orders-scroll" role="region" aria-label={label} tabIndex={0}>{children}</div>;
}
