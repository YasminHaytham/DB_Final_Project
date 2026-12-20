import { useState } from "react";
import { IoEyeOffOutline, IoEyeOutline } from "react-icons/io5";

// Labelled input used by Login and Signup. `reveal` adds a show/hide toggle for passwords.
export default function AuthField({ id, label, error, hint, type = "text", multiline = false, options = null, reveal = false, ...input }) {
  const [shown, setShown] = useState(false);
  const describedBy = error ? id + "-error" : hint ? id + "-hint" : undefined;
  const props = { id, "aria-invalid": Boolean(error), "aria-describedby": describedBy, ...input };

  return (
    <div className="oldleaf-field">
      <label className="body-6" htmlFor={id}>{label}</label>
      <div className={error ? "oldleaf-field-control invalid" : "oldleaf-field-control"}>
        {options ? (
          <select {...props}>
            {options.map((option) => {
              const { value, label } = typeof option === "string" ? { value: option, label: option } : option;
              return <option key={value} value={value}>{label}</option>;
            })}
          </select>
        ) : multiline ? <textarea rows={3} {...props} /> : <input type={reveal && shown ? "text" : type} {...props} />}
        {reveal && (
          <button className="oldleaf-field-toggle" type="button" aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown} onClick={() => setShown((value) => !value)}>
            {shown ? <IoEyeOffOutline aria-hidden="true" /> : <IoEyeOutline aria-hidden="true" />}
          </button>
        )}
      </div>
      {error ? <p className="oldleaf-field-error caption-5" id={id + "-error"}>{error}</p> : hint ? <p className="oldleaf-field-hint caption-5" id={id + "-hint"}>{hint}</p> : null}
    </div>
  );
}
