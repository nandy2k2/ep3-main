import React from 'react';
import {Alert, Button} from '@mui/material';
export function programwiseForm2aState(context) {
  const submitted=!!context?.singleSubmission || !!context?.singleSubmissionLocked || !!context?.paidSubmissionLocked;
  const paid=!!context?.paidSubmissionLocked;
  const noFee=submitted && context?.singleSubmission?.totalfee != null && Number(context.singleSubmission.totalfee)<=0;
  return {submitted,payDisabled:!submitted || paid || noFee,message:!submitted?'':paid?'Exam form already submitted and paid. Submit and Pay fees are disabled.':noFee?'Exam form already submitted. No fee is payable. Submit and Pay fees are disabled.':'Exam form already submitted. Submit is disabled. You can pay the outstanding fees.'};
}
export default function ProgramwiseForm2aStatus({context,busy,onPay}) {
  const state=programwiseForm2aState(context);
  return <>{state.message&&<Alert sx={{flexBasis:'100%'}} severity={context?.paidSubmissionLocked?'success':'info'}>{state.message}</Alert>}<Button sx={{whiteSpace:'nowrap',minWidth:120}} variant="contained" size="large" disabled={busy || state.payDisabled} onClick={()=>{if(!state.payDisabled)onPay();}}>Pay fees</Button></>;
}
