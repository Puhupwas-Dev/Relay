export interface ExpeditionState {
  active: boolean;
  districtId: string;
  turn: number;
  discoveredNodes: string[];
  supplies: number;
}

export function createExpeditionState(districtId = 'foundry', supplies = 3): ExpeditionState {
  return { active: true, districtId, turn: 0, discoveredNodes: [], supplies };
}

export function stepExpedition(state: ExpeditionState, nodeId?: string): ExpeditionState {
  const discoveredNodes = nodeId && !state.discoveredNodes.includes(nodeId)
    ? [...state.discoveredNodes, nodeId]
    : [...state.discoveredNodes];
  return {
    ...state,
    turn: state.turn + 1,
    discoveredNodes,
    supplies: Math.max(0, state.supplies - (nodeId ? 1 : 0)),
  };
}
