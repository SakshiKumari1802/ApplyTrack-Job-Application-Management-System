import { useState } from 'react'
import { ArrowRight, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/auth/AuthLayout.jsx'
import { FormField } from '../components/auth/FormField.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getApiErrorMessage } from '../utils/apiError.js'

const initialValues = { name: '', email: '', password: '', confirmPassword: '' }

const validate = (values) => {
  const errors = {}
  if (values.name.trim().length < 2) {
    errors.name = 'Enter your name (at least 2 characters).'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }
  if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.'
  } else if (new TextEncoder().encode(values.password).length > 72) {
    errors.password = 'Password must be no more than 72 UTF-8 bytes.'
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.'
  }
  return errors
}

function RegisterPage() {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [requestError, setRequestError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const updateField = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: '' }))
    setRequestError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    setRequestError('')

    if (Object.keys(nextErrors).length) {
      return
    }

    setSubmitting(true)
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setRequestError(getApiErrorMessage(error, 'Could not create your account.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Make your next move"
      subtitle="Create your free workspace and make your job search feel more organized."
      footer={
        <p>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      }
    >
      <form className="auth-form" onSubmit={submit} noValidate>
        {requestError && <div className="form-alert" role="alert">{requestError}</div>}
        <FormField
          id="name"
          label="Your name"
          value={values.name}
          onChange={updateField}
          placeholder="Sam Taylor"
          autoComplete="name"
          error={errors.name}
          Icon={UserRound}
        />
        <FormField
          id="email"
          label="Email address"
          type="email"
          value={values.email}
          onChange={updateField}
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email}
          Icon={Mail}
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          value={values.password}
          onChange={updateField}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          error={errors.password}
          Icon={LockKeyhole}
        />
        <FormField
          id="confirmPassword"
          label="Confirm password"
          type="password"
          value={values.confirmPassword}
          onChange={updateField}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={errors.confirmPassword}
          Icon={LockKeyhole}
        />
        <button type="submit" className="button button--primary auth-submit" disabled={submitting}>
          <span>{submitting ? 'Creating account…' : 'Create account'}</span>
          {!submitting && <ArrowRight size={17} aria-hidden="true" />}
        </button>
      </form>
    </AuthLayout>
  )
}

export default RegisterPage
