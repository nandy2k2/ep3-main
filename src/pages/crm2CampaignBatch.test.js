import { createCampaignBatch, sendCampaignBatches } from './crm2CampaignBatch';
const payload = { ids: Array.from({ length: 123 }, (_, i) => `lead${i}`), requestId: 'abcdefghijklmnop', message: 'Frozen message' };
test('all recipients beyond 50 are sent in bounded batches with cumulative progress', async () => {
  const state = createCampaignBatch(payload), updates = [];
  const send = jest.fn(async body => ({ status: 'Completed', sent: body.ids.length - 1, failed: 1, unknown: 0 }));
  const result = await sendCampaignBatches(state, send, progress => updates.push(progress));
  expect(send).toHaveBeenCalledTimes(13);
  expect(send.mock.calls.flatMap(([body]) => body.ids)).toEqual(payload.ids);
  expect(send.mock.calls.every(([body]) => body.ids.length <= 10)).toBe(true);
  expect(result).toEqual({ total: 123, processed: 123, sent: 110, failed: 13, unknown: 0, percentage: 100 });
  expect(updates[0].percentage).toBe(0);
  expect(updates[1].percentage).toBe(8);
});
test('failed batch resumes with the same request ID and never repeats confirmed batches', async () => {
  const state = createCampaignBatch({ ...payload, ids: payload.ids.slice(0, 23) });
  const send = jest.fn().mockResolvedValueOnce({ status: 'Completed', sent: 9, failed: 0, unknown: 1 }).mockRejectedValueOnce(new Error('Disconnected'));
  await expect(sendCampaignBatches(state, send, jest.fn())).rejects.toThrow('Disconnected');
  expect(state.processed).toBe(10);
  const resume = jest.fn(async body => ({ status: 'Completed', sent: body.ids.length, failed: 0, unknown: 0 }));
  const result = await sendCampaignBatches(state, resume, jest.fn());
  expect(resume.mock.calls[0][0]).toEqual(send.mock.calls[1][0]);
  expect(resume.mock.calls.flatMap(([body]) => body.ids)).toEqual(payload.ids.slice(10, 23));
  expect(result).toMatchObject({ sent: 22, unknown: 1, processed: 23, percentage: 100 });
});
test('in-progress or incomplete outcomes do not advance or claim success', async () => {
  for (const result of [{ status: 'Sending' }, { status: 'Completed', sent: 2 }]) {
    const state = createCampaignBatch(payload);
    await expect(sendCampaignBatches(state, async () => result, jest.fn())).rejects.toThrow();
    expect(state.processed).toBe(0);
  }
});
