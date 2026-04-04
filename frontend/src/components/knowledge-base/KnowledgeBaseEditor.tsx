import React, { useRef, useEffect } from 'react'
import { Box, useTheme } from '@mui/material'
import {
  MDXEditor,
  headingsPlugin,
  listsPlugin,
  quotePlugin,
  thematicBreakPlugin,
  markdownShortcutPlugin,
  linkPlugin,
  linkDialogPlugin,
  tablePlugin,
  codeBlockPlugin,
  codeMirrorPlugin,
  toolbarPlugin,
  UndoRedo,
  BoldItalicUnderlineToggles,
  BlockTypeSelect,
  CreateLink,
  InsertTable,
  ListsToggle,
  InsertThematicBreak,
  CodeToggle,
  type MDXEditorMethods,
} from '@mdxeditor/editor'
import '@mdxeditor/editor/style.css'

interface KnowledgeBaseEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

const KnowledgeBaseEditor: React.FC<KnowledgeBaseEditorProps> = ({
  value,
  onChange,
  placeholder = 'Start writing your article…',
}) => {
  const editorRef = useRef<MDXEditorMethods>(null)
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  // Sync external value changes into the editor
  useEffect(() => {
    if (editorRef.current) {
      const current = editorRef.current.getMarkdown()
      if (current !== value) {
        editorRef.current.setMarkdown(value)
      }
    }
  }, [value])

  return (
    <Box
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        overflow: 'hidden',
        '& .mdxeditor': {
          fontFamily: theme.typography.fontFamily,
        },
        // Style the toolbar
        '& [role="toolbar"]': {
          bgcolor: isDark ? 'grey.900' : 'grey.50',
          borderBottom: 1,
          borderColor: 'divider',
        },
        // Editor content area
        '& .mdxeditor .cm-editor': {
          minHeight: 300,
        },
        '& .mdxeditor [role="textbox"]': {
          minHeight: 300,
          px: 2,
          py: 1,
        },
      }}
    >
      <MDXEditor
        ref={editorRef}
        markdown={value}
        onChange={onChange}
        placeholder={placeholder}
        className={isDark ? 'dark-theme' : ''}
        plugins={[
          headingsPlugin(),
          listsPlugin(),
          quotePlugin(),
          thematicBreakPlugin(),
          markdownShortcutPlugin(),
          linkPlugin(),
          linkDialogPlugin(),
          tablePlugin(),
          codeBlockPlugin({ defaultCodeBlockLanguage: '' }),
          codeMirrorPlugin({
            codeBlockLanguages: {
              '': 'Plain Text',
              js: 'JavaScript',
              ts: 'TypeScript',
              jsx: 'JSX',
              tsx: 'TSX',
              python: 'Python',
              sql: 'SQL',
              bash: 'Bash',
              json: 'JSON',
              html: 'HTML',
              css: 'CSS',
              yaml: 'YAML',
            },
          }),
          toolbarPlugin({
            toolbarContents: () => (
              <>
                <UndoRedo />
                <BlockTypeSelect />
                <BoldItalicUnderlineToggles />
                <CodeToggle />
                <CreateLink />
                <ListsToggle />
                <InsertTable />
                <InsertThematicBreak />
              </>
            ),
          }),
        ]}
      />
    </Box>
  )
}

export default KnowledgeBaseEditor
