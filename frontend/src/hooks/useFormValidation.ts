import { useState, useCallback } from 'react'

export interface ValidationRules {
  [fieldName: string]: {
    required?: boolean | string
    email?: boolean | string
    minLength?: { length: number; message: string }
    pattern?: { regex: RegExp; message: string }
    custom?: (value: any) => string | null
  }
}

export interface FormErrors {
  [fieldName: string]: string
}

export interface UseFormValidationResult {
  errors: FormErrors
  validateField: (fieldName: string, value: any) => void
  validateForm: (formData: Record<string, any>) => boolean
  clearErrors: () => void
  setFieldError: (fieldName: string, error: string) => void
  clearFieldError: (fieldName: string) => void
}

export const useFormValidation = (rules: ValidationRules): UseFormValidationResult => {
  const [errors, setErrors] = useState<FormErrors>({})

  const validateField = useCallback(
    (fieldName: string, value: any) => {
      const fieldRules = rules[fieldName]
      if (!fieldRules) return

      let error: string | null = null

      // Check required
      if (fieldRules.required) {
        if (!value || (typeof value === 'string' && !value.trim())) {
          error =
            typeof fieldRules.required === 'string'
              ? fieldRules.required
              : `${fieldName} is required`
        }
      }

      // Check email
      if (!error && fieldRules.email && value) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(value)) {
          error = typeof fieldRules.email === 'string' ? fieldRules.email : 'Invalid email format'
        }
      }

      // Check minLength
      if (!error && fieldRules.minLength && value) {
        if (value.length < fieldRules.minLength.length) {
          error = fieldRules.minLength.message
        }
      }

      // Check pattern
      if (!error && fieldRules.pattern && value) {
        if (!fieldRules.pattern.regex.test(value)) {
          error = fieldRules.pattern.message
        }
      }

      // Check custom
      if (!error && fieldRules.custom) {
        error = fieldRules.custom(value)
      }

      // Update errors state
      setErrors((prevErrors) => {
        if (error) {
          return { ...prevErrors, [fieldName]: error }
        } else {
          const { [fieldName]: _, ...rest } = prevErrors
          return rest
        }
      })
    },
    [rules]
  )

  const validateForm = useCallback(
    (formData: Record<string, any>): boolean => {
      const newErrors: FormErrors = {}

      Object.keys(rules).forEach((fieldName) => {
        const value = formData[fieldName]
        const fieldRules = rules[fieldName]

        let error: string | null = null

        // Check required
        if (fieldRules.required) {
          if (!value || (typeof value === 'string' && !value.trim())) {
            error =
              typeof fieldRules.required === 'string'
                ? fieldRules.required
                : `${fieldName} is required`
          }
        }

        // Check email
        if (!error && fieldRules.email && value) {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
          if (!emailRegex.test(value)) {
            error = typeof fieldRules.email === 'string' ? fieldRules.email : 'Invalid email format'
          }
        }

        // Check minLength
        if (!error && fieldRules.minLength && value) {
          if (value.length < fieldRules.minLength.length) {
            error = fieldRules.minLength.message
          }
        }

        // Check pattern
        if (!error && fieldRules.pattern && value) {
          if (!fieldRules.pattern.regex.test(value)) {
            error = fieldRules.pattern.message
          }
        }

        // Check custom
        if (!error && fieldRules.custom) {
          error = fieldRules.custom(value)
        }

        if (error) {
          newErrors[fieldName] = error
        }
      })

      setErrors(newErrors)
      return Object.keys(newErrors).length === 0
    },
    [rules]
  )

  const clearErrors = useCallback(() => {
    setErrors({})
  }, [])

  const setFieldError = useCallback((fieldName: string, error: string) => {
    setErrors((prevErrors) => ({
      ...prevErrors,
      [fieldName]: error,
    }))
  }, [])

  const clearFieldError = useCallback((fieldName: string) => {
    setErrors((prevErrors) => {
      const { [fieldName]: _, ...rest } = prevErrors
      return rest
    })
  }, [])

  return {
    errors,
    validateField,
    validateForm,
    clearErrors,
    setFieldError,
    clearFieldError,
  }
}
