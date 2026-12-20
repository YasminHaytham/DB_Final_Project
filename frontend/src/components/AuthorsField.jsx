import { IoAdd, IoClose } from "react-icons/io5";

// One or more authors: a book can have several. `value` is an array of strings.
export default function AuthorsField({ id, value, onChange, error }) {
  const set = (index, text) => onChange(value.map((author, i) => (i === index ? text : author)));
  return (
    <fieldset className="oldleaf-authors" aria-describedby={error ? id + "-error" : undefined}>
      <legend className="body-6">Author(s)</legend>
      {value.map((author, index) => (
        <div key={index} className={error && !author.trim() ? "oldleaf-field-control invalid" : "oldleaf-field-control"}>
          <input id={id + "-" + index} type="text" aria-label={"Author " + (index + 1)} aria-invalid={Boolean(error)} autoComplete="off" value={author} onChange={(event) => set(index, event.target.value)} />
          {value.length > 1 && (
            <button className="oldleaf-field-toggle" type="button" aria-label={"Remove author " + (index + 1)} onClick={() => onChange(value.filter((_, i) => i !== index))}>
              <IoClose aria-hidden="true" />
            </button>
          )}
        </div>
      ))}
      <button className="oldleaf-authors-add body-6" type="button" onClick={() => onChange([...value, ""])}>
        <IoAdd aria-hidden="true" /> Add another author
      </button>
      {error && <p className="oldleaf-field-error caption-5" id={id + "-error"}>{error}</p>}
    </fieldset>
  );
}
