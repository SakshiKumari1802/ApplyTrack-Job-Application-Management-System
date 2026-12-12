export const FormField = ({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  Icon,
}) => (
  <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className={`input-wrap${error ? ' input-wrap--error' : ''}`}>
      {Icon && <Icon size={17} aria-hidden="true" />}
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        required
      />
    </div>
    {error && <span id={`${id}-error`} className="field-error">{error}</span>}
  </div>
)
