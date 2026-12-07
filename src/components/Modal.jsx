import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { dateKey } from '../utils/dates.js'

function ModalField({ field, value, onChange }) {
  const commonProps = { required: field.required, value: value ?? '', onChange: (event) => onChange(event.target.value) }
  let input
  if (field.type === 'textarea') input = <textarea {...commonProps} rows="4" placeholder={field.placeholder} />
  else if (field.type === 'select') input = <select {...commonProps}>{field.options.map((option) => <option value={option} key={option}>{option.charAt(0).toUpperCase() + option.slice(1)}</option>)}</select>
  else input = <input {...commonProps} type={field.type || 'text'} min={field.min} max={field.max} step={field.step} placeholder={field.placeholder} />

  return <label className={`form-field ${field.type === 'textarea' ? 'full' : ''}`}>
    <span>{field.label}{field.required && <i> *</i>}</span>
    {input}
  </label>
}

export default function Modal({ open, onClose, title, fields, initial = {}, onSave, saving = false }) {
  const [values, setValues] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    setValues(Object.fromEntries(fields.map((field) => [field.name, initial[field.name] ?? (field.defaultToday ? dateKey() : field.defaultValue ?? '')])))
  }, [open, fields, initial])

  if (!open) return null
  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      await onSave(values)
      onClose()
    } catch (error_) {
      setError(error_.message || 'Could not save this item. Please try again.')
    }
  }

  return <div className="modal-backdrop">
    <dialog open className="modal-panel" aria-labelledby="modal-title">
      <div className="modal-heading"><div><span className="eyebrow">YOUR ORBIT</span><h2 id="modal-title">{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          {fields.map((field) => <ModalField key={field.name} field={field} value={values[field.name]} onChange={(value) => setValues((current) => ({ ...current, [field.name]: value }))} />)}
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions"><button className="button-secondary" type="button" onClick={onClose}>Cancel</button><button className="button-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</button></div>
      </form>
    </dialog>
  </div>
}