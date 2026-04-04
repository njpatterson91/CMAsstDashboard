/**
 * Custom Handlebars helpers for JsReport templates.
 * Registered at server startup.
 */

function lowercase(str) {
  if (typeof str === 'string') {
    return str.toLowerCase()
  }
  return str
}

module.exports = { lowercase }
