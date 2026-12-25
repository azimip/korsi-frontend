type ChoiceProps<T extends string | number> = {
  legend: string;
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  hint?: string;
};

/** A row of buttons where exactly one is selected. */
export function Choice<T extends string | number>({
  legend,
  name,
  value,
  onChange,
  options,
  hint,
}: ChoiceProps<T>) {
  return (
    <fieldset className="mt-8">
      <legend className="font-display text-2xl">{legend}</legend>
      <div
        className="mt-3 grid gap-2"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className="btn btn-quiet cursor-pointer px-1 text-base has-checked:border-cream has-checked:bg-cream has-checked:text-night has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-saffron"
          >
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
      {hint && <p className="mt-3 leading-relaxed text-rose">{hint}</p>}
    </fieldset>
  );
}
