import React from 'react'
import { Tooltip, Typography } from '@mui/material'
import { getDefinition } from '../../utils/domainGlossary'

interface DomainTermProps {
  /** The term to look up in the glossary */
  term: string
  /** Override display text (defaults to term) */
  children?: React.ReactNode
}

/**
 * Wraps a domain-specific term with a tooltip showing its definition.
 * If the term isn't in the glossary, renders the text without a tooltip.
 */
const DomainTerm: React.FC<DomainTermProps> = ({ term, children }) => {
  const definition = getDefinition(term)

  if (!definition) {
    return <>{children ?? term}</>
  }

  return (
    <Tooltip title={definition} arrow>
      <Typography
        component="span"
        sx={{
          textDecoration: 'underline dotted',
          textUnderlineOffset: '3px',
          cursor: 'help',
        }}
      >
        {children ?? term}
      </Typography>
    </Tooltip>
  )
}

export default DomainTerm
