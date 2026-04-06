import React, { useMemo, useState } from 'react'
import { Popover, MenuItem } from '@mui/material'
import type { SpreadsheetColumn, ColumnConfig, SpreadsheetRowData } from '../../types/spreadsheet'

type AggType = 'sum' | 'avg' | 'min' | 'max' | 'count'

interface GroupSummaryRowProps {
  columns: SpreadsheetColumn[]
  rows: SpreadsheetRowData[]
  columnConfigs: Map<number, ColumnConfig>
  groupColor: string
}

function getCellValue(row: SpreadsheetRowData, columnId: number): unknown {
  return row[`col_${columnId}`]
}

const GroupSummaryRow: React.FC<GroupSummaryRowProps> = ({ columns, rows, groupColor }) => {
  const [aggTypes, setAggTypes] = useState<Record<number, AggType>>({})
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const [activeColId, setActiveColId] = useState<number | null>(null)

  const summaries = useMemo(() => {
    const result: Record<number, { display: string; hasData: boolean }> = {}
    for (const col of columns) {
      const aggType = aggTypes[col.id] || 'sum'
      const values: number[] = []
      let nonEmpty = 0

      for (const row of rows) {
        const val = getCellValue(row, col.id)
        if (val != null && val !== '') {
          nonEmpty++
          const num = Number(val)
          if (!isNaN(num)) values.push(num)
        }
      }

      if (col.column_type === 'number') {
        if (values.length === 0) {
          result[col.id] = { display: '—', hasData: false }
        } else {
          let computed: number
          switch (aggType) {
            case 'sum': computed = values.reduce((a, b) => a + b, 0); break
            case 'avg': computed = values.reduce((a, b) => a + b, 0) / values.length; break
            case 'min': computed = Math.min(...values); break
            case 'max': computed = Math.max(...values); break
            case 'count': computed = values.length; break
          }
          result[col.id] = {
            display: `${aggType === 'count' ? '' : ''}${Number.isInteger(computed) ? computed : computed.toFixed(2)}`,
            hasData: true,
          }
        }
      } else if (col.column_type === 'status' || col.column_type === 'dropdown') {
        // Show count of non-empty
        result[col.id] = {
          display: nonEmpty > 0 ? `${nonEmpty}/${rows.length}` : '—',
          hasData: nonEmpty > 0,
        }
      } else {
        result[col.id] = {
          display: nonEmpty > 0 ? `${nonEmpty}` : '—',
          hasData: nonEmpty > 0,
        }
      }
    }
    return result
  }, [columns, rows, aggTypes])

  const handleAggClick = (e: React.MouseEvent<HTMLElement>, colId: number) => {
    e.stopPropagation()
    setActiveColId(colId)
    setAnchorEl(e.currentTarget)
  }

  const handleAggSelect = (aggType: AggType) => {
    if (activeColId != null) {
      setAggTypes(prev => ({ ...prev, [activeColId]: aggType }))
    }
    setAnchorEl(null)
    setActiveColId(null)
  }

  return (
    <>
      <tr className="monday-summary-row">
        <td className="row-num-cell" style={{ '--group-color': groupColor } as React.CSSProperties}>
          <span style={{ fontSize: 10, color: 'var(--monday-text-secondary)', fontWeight: 600 }}>Σ</span>
        </td>
        {columns.map(col => {
          const summary = summaries[col.id]
          const isNumber = col.column_type === 'number'
          const aggType = aggTypes[col.id] || 'sum'
          return (
            <td key={col.id} className="monday-summary-cell">
              <div
                className="monday-cell-content"
                style={{
                  justifyContent: isNumber ? 'flex-end' : 'center',
                  cursor: isNumber ? 'pointer' : 'default',
                  gap: 4,
                }}
                onClick={isNumber ? (e) => handleAggClick(e, col.id) : undefined}
              >
                {isNumber && summary?.hasData && (
                  <span style={{ fontSize: 10, textTransform: 'uppercase', opacity: 0.6, fontWeight: 600 }}>
                    {aggType}
                  </span>
                )}
                <span style={{ fontWeight: 600, fontSize: 13 }}>
                  {summary?.display || '—'}
                </span>
              </div>
            </td>
          )
        })}
        <td />
      </tr>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        PaperProps={{ sx: { borderRadius: 2, minWidth: 120, boxShadow: '0 4px 16px rgba(0,0,0,0.12)' } }}
      >
        {(['sum', 'avg', 'min', 'max', 'count'] as AggType[]).map(t => (
          <MenuItem
            key={t}
            onClick={() => handleAggSelect(t)}
            selected={activeColId != null && (aggTypes[activeColId] || 'sum') === t}
            sx={{ fontSize: 13, textTransform: 'capitalize' }}
          >
            {t}
          </MenuItem>
        ))}
      </Popover>
    </>
  )
}

export default GroupSummaryRow
