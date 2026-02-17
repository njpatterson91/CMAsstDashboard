/**
 * Helper function to extract a readable error message from API response
 * Handles various error formats including Pydantic validation errors
 */
export const getErrorMessage = (error: any, fallback: string = 'An error occurred'): string => {
  if (typeof error === 'string') return error
  
  // Handle axios error
  if (error.response?.data) {
    const detail = error.response.data.detail
    
    // If detail is a string
    if (typeof detail === 'string') return detail
    
    // If detail is an array (Pydantic validation errors)
    if (Array.isArray(detail)) {
      return detail.map((err: any) => {
        if (typeof err === 'string') return err
        if (err.msg) return err.msg
        return JSON.stringify(err)
      }).join(', ')
    }
    
    // If detail is an object with msg property
    if (detail && typeof detail === 'object' && detail.msg) {
      return detail.msg
    }
    
    // If detail is just an object, try to make it readable
    if (detail && typeof detail === 'object') {
      try {
        return JSON.stringify(detail)
      } catch {
        return String(detail)
      }
    }
  }
  
  // Fallback to error message or default
  return error.message || fallback
}
