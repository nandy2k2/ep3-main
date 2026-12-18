export const campaignBatchSize = 10;

export function createCampaignBatch(payload) {
  return { payload: { ...payload, ids: [...payload.ids] }, processed: 0, sent: 0, failed: 0, unknown: 0 };
}

export function campaignBatchProgress(state) {
  const total = state.payload.ids.length;
  return { total, processed: state.processed, sent: state.sent, failed: state.failed, unknown: state.unknown, percentage: total ? Math.floor(state.processed * 100 / total) : 0 };
}

export async function sendCampaignBatches(state, send, onProgress) {
  onProgress(campaignBatchProgress(state));
  while (state.processed < state.payload.ids.length) {
    const ids = state.payload.ids.slice(state.processed, state.processed + campaignBatchSize);
    const result = await send({ ...state.payload, ids, requestId: `${state.payload.requestId}-${state.processed}` });
    if (result.status !== 'Completed') throw new Error('The current batch is still processing. Check the campaign report, then resume sending.');
    const counts = ['sent', 'failed', 'unknown'].map(key => Number(result[key] || 0));
    if (counts.some(value => !Number.isInteger(value) || value < 0) || counts.reduce((sum, value) => sum + value, 0) !== ids.length) throw new Error('Batch outcome is incomplete. Check the campaign report before resuming.');
    state.sent += counts[0]; state.failed += counts[1]; state.unknown += counts[2];
    state.processed += ids.length;
    onProgress(campaignBatchProgress(state));
  }
  return campaignBatchProgress(state);
}
