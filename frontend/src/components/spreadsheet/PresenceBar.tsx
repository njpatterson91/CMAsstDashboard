import React from 'react'
import { Avatar, AvatarGroup, Tooltip, Box, Typography } from '@mui/material'
import type { WSPresenceUser } from '../../types/spreadsheet'

const PRESENCE_COLORS = ['#0073ea', '#00c875', '#e2445c', '#fdab3d', '#a25ddc', '#579bfc', '#ff642e', '#cab641']

interface PresenceBarProps {
  users: WSPresenceUser[]
  isConnected: boolean
}

const PresenceBar: React.FC<PresenceBarProps> = ({ users, isConnected }) => {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
      {/* Connection indicator — subtle dot */}
      <Box
        sx={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          bgcolor: isConnected ? '#00c875' : '#e2445c',
          boxShadow: isConnected ? '0 0 6px rgba(0,200,117,0.4)' : '0 0 6px rgba(226,68,92,0.4)',
          flexShrink: 0,
        }}
      />

      {users.length > 0 && (
        <AvatarGroup
          max={5}
          sx={{
            '& .MuiAvatar-root': {
              width: 30,
              height: 30,
              fontSize: 12,
              fontWeight: 700,
              border: '2px solid #fff',
            },
          }}
        >
          {users.map((u, idx) => {
            const color = PRESENCE_COLORS[idx % PRESENCE_COLORS.length]
            const initials = u.display_name
              .split(' ')
              .map(w => w.charAt(0))
              .slice(0, 2)
              .join('')
              .toUpperCase()

            return (
              <Tooltip
                key={u.user_id}
                title={
                  <Box>
                    <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{u.display_name}</Typography>
                    {u.editing_cell && (
                      <Typography sx={{ fontSize: 11, color: '#aaa' }}>
                        Currently editing...
                      </Typography>
                    )}
                  </Box>
                }
                arrow
              >
                <Avatar sx={{ bgcolor: color }}>
                  {initials}
                </Avatar>
              </Tooltip>
            )
          })}
        </AvatarGroup>
      )}
    </Box>
  )
}

export default PresenceBar
