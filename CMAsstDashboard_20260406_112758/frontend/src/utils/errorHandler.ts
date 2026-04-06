/**
 * Helper function to extract a readable error message from API response
 * Handles various error formats including Pydantic validation errors
 */

/** Maps common raw error strings to user-friendly messages */
const ERROR_MESSAGE_MAP: Record<string, string> = {
  'field required': 'This field is required',
  'value is not a valid email address': 'Please enter a valid email address',
  'value is not a valid integer': 'Please enter a whole number',
  'ensure this value has at least 1 characters': 'This field cannot be empty',
  'ensure this value has at most': 'This value is too long',
  'value is not a valid float': 'Please enter a valid number',
  'none is not an allowed value': 'This field is required',
  'string does not match regex': 'Invalid format',
  'value could not be parsed to a boolean': 'Please enter true or false',
  'value is not a valid date': 'Please enter a valid date',
  'value is not none': 'This field must be empty',
  'Network Error': 'Unable to reach the server. Check your connection.',
  'Request failed with status code 401': 'Your session has expired. Please log in again.',
  'Request failed with status code 403': 'You don\u2019t have permission to do this.',
  'Request failed with status code 404': 'The requested resource was not found.',
  'Request failed with status code 409': 'This conflicts with an existing record.',
  'Request failed with status code 500': 'Something went wrong on the server. Please try again.',
}

function humanize(raw: string): string {
  const lower = raw.toLowerCase()
  for (const [pattern, friendly] of Object.entries(ERROR_MESSAGE_MAP)) {
    if (lower.includes(pattern.toLowerCase())) return friendly
  }
  return raw
}

export const getErrorMessage = (error: unknown, fallback: string = 'An error occurred'): string => {
  if (typeof error === 'string') return humanize(error)
  
  if (error == null || typeof error !== 'object') return fallback

  const errObj = error as Record<string, unknown>
  
  // Handle axios error
  const response = errObj.response as Record<string, unknown> | undefined
  if (response?.data) {
    const data = response.data as Record<string, unknown>
    const detail = data.detail
    
    // If detail is a string
    if (typeof detail === 'string') return humanize(detail)
    
    // If detail is an array (Pydantic validation errors)
    if (Array.isArray(detail)) {
      return detail.map((err: unknown) => {
        if (typeof err === 'string') return humanize(err)
        if (err && typeof err === 'object' && 'msg' in err) return humanize(String((err as Record<string, unknown>).msg))
        return 'Invalid value'
      }).join(', ')
    }
    
    // If detail is an object with msg property
    if (detail && typeof detail === 'object' && 'msg' in detail) {
      return humanize(String((detail as Record<string, unknown>).msg))
    }
    
    // If detail is just an object, return a generic message
    if (detail && typeof detail === 'object') {
      return 'The server returned an unexpected error. Please try again.'
    }
  }
  
  // Handle error message from axios or native Error
  if ('message' in errObj && typeof errObj.message === 'string') return humanize(errObj.message)

  return fallback
}

/**
 * Scroll to the first form element with an error.
 * Works with fields that have `name` or `aria-invalid="true"`.
 */
export const scrollToError = (fieldName?: string) => {
  const selector = fieldName
    ? `[name="${fieldName}"], #${CSS.escape(fieldName)}`
    : '[aria-invalid="true"]'
  const el = document.querySelector<HTMLElement>(selector)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.focus()
  }
}
