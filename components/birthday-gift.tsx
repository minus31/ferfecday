export function BirthdayGift({ open = false }: { open?: boolean }) {
  return (
    <div className="birthday-gift" data-open={open} aria-hidden="true">
      <span className="birthday-gift__sparkles">✦ <span>✦</span> ✧</span>
      <span className="birthday-gift__box" />
      <span className="birthday-gift__lid">
        <span className="birthday-gift__bow" />
      </span>
    </div>
  );
}
