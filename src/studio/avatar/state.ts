// Visual states of the Edition Loom assistant avatar, copied from contexta-server
// src/components/agent/avatar/state.ts (without the turn mapping, which needs server modules).
export type AssistantAvatarState =
  | 'idle'
  | 'understanding'
  | 'acting'
  | 'composing'
  | 'input'
  | 'confirmation'
  | 'completed'
  | 'failed'
  | 'interrupted'

export type AssistantAvatarPresentation = {
  state: AssistantAvatarState
  animated: boolean
  followPointer?: boolean
}
