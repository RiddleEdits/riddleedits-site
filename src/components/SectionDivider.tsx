export function SectionDivider({ label = '' }: { label?: string }) {
  return (
    <div className="section-divider" role="separator" aria-label={label || undefined}>
      <i className="sd-line" aria-hidden="true" />
    </div>
  );
}
