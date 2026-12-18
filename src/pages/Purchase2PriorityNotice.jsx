import React, { memo, useEffect, useState } from 'react';
import { Alert } from '@mui/material';
import ep1 from '../api/ep1';

export default memo(function Purchase2PriorityNotice({ priority, colid, email, refreshKey }) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true });
    ep1.get('/api/v2/purchase2/priority-allowance', { params: { colid, email }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setState({ data }); })
      .catch(() => { if (!controller.signal.aborted) setState({ error: true }); });
    return () => controller.abort();
  }, [colid, email, refreshKey]);
  const rules = priority === 'Urgent' ? 'Maximum 5 Urgent PRs per user per week.' : 'Maximum 2 pending Critical PRs per user.';
  const quota = state.data?.[priority];
  return <Alert severity={priority === 'Critical' ? 'error' : priority === 'Urgent' ? 'warning' : 'info'} role="status" aria-live="polite" sx={{ mb: 2, whiteSpace: 'normal' }}>
    {priority === 'Normal' ? 'Normal priority: Unlimited PRs. You can create as many as needed.' : `${priority} priority: ${rules} ${state.loading ? 'Checking remaining allowance...' : state.error || !quota ? 'Unable to load remaining allowance. Limits will still be checked on submission.' : `${quota.used} used${priority === 'Critical' ? ' (pending)' : ' this week'}. You can create ${quota.remaining} more ${priority} PR${quota.remaining === 1 ? '' : 's'}.`}`}
  </Alert>;
});
