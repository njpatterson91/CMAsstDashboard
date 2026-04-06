import React, { useState } from 'react'
import {
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Chip,
  Collapse,
} from '@mui/material'
import {
  Folder as FolderIcon,
  InsertDriveFile as FileIcon,
  ExpandMore as ExpandMoreIcon,
  ChevronRight as ChevronRightIcon,
} from '@mui/icons-material'

/** Recursive tree node structure: keys are names, values are child nodes. */
export interface TreeNode {
  [key: string]: TreeNode
}

interface TreeBranchProps {
  name: string
  node: TreeNode
  depth: number
}

/**
 * Recursive file-system tree component.
 * Renders folders and files with expand/collapse, sorting folders first.
 */
const TreeBranch: React.FC<TreeBranchProps> = ({ name, node, depth }) => {
  const children = Object.keys(node)
  const isLeaf = children.length === 0
  const [open, setOpen] = useState(depth < 3)

  if (isLeaf) {
    return (
      <ListItem disablePadding sx={{ pl: depth * 2.5 }}>
        <ListItemIcon sx={{ minWidth: 32 }}>
          <FileIcon fontSize="small" color="action" />
        </ListItemIcon>
        <ListItemText
          primary={name}
          primaryTypographyProps={{ fontSize: '0.875rem', fontFamily: 'monospace' }}
        />
      </ListItem>
    )
  }

  return (
    <>
      <ListItemButton onClick={() => setOpen(!open)} sx={{ pl: depth * 2.5, py: 0.25 }}>
        <ListItemIcon sx={{ minWidth: 24 }}>
          {open ? <ExpandMoreIcon fontSize="small" /> : <ChevronRightIcon fontSize="small" />}
        </ListItemIcon>
        <ListItemIcon sx={{ minWidth: 32 }}>
          <FolderIcon fontSize="small" color="primary" />
        </ListItemIcon>
        <ListItemText
          primary={name}
          primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 600, fontFamily: 'monospace' }}
        />
        <Chip label={children.length} size="small" variant="outlined" sx={{ ml: 1, height: 20, fontSize: '0.7rem' }} />
      </ListItemButton>
      <Collapse in={open} timeout="auto" unmountOnExit>
        <List disablePadding>
          {children
            .sort((a, b) => {
              const aIsFolder = Object.keys(node[a]).length > 0
              const bIsFolder = Object.keys(node[b]).length > 0
              if (aIsFolder && !bIsFolder) return -1
              if (!aIsFolder && bIsFolder) return 1
              return a.localeCompare(b)
            })
            .map((child) => (
              <TreeBranch key={child} name={child} node={node[child]} depth={depth + 1} />
            ))}
        </List>
      </Collapse>
    </>
  )
}

export default TreeBranch
