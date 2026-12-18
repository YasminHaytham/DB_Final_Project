export default function FormField({ label, name, type = "text", value, onChange, required = false }) {
  return (
    <div style={{ marginBottom: "12px" }}>
      <label htmlFor={name} style={{ display: "block" }}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        required={required}
      />
    </div>
  );
}