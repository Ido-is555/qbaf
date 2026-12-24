import { AGENT_STATUS_DISPLAY } from '../../constants/agentConfig'
import type { AgentStatus } from '../../types/execution'
import { StatusBadge } from '../common/StatusBadge'

interface AgentStatusBadgeProps {
  status: AgentStatus
}

export function AgentStatusBadge({ status }: AgentStatusBadgeProps) {
  return <StatusBadge {...AGENT_STATUS_DISPLAY[status]} />
}
