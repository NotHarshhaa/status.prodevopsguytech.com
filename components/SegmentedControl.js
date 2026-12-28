/** Grey pill track with a raised white segment for the current choice */
export default function SegmentedControl({ label, options, value, onChange }) {
  return (
    <div className="seg-scroll">
      <div className="seg" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={value === option.value}
            className={`seg-item ${value === option.value ? "seg-item-active" : ""}`}
          >
            {option.label}
            {option.count != null && (
              <span className="ml-1.5 tabular-nums opacity-60">{option.count}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
