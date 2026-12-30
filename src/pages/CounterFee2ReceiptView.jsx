/* localized dynamic presentation */
import {UiText} from '../localization/Localized';
import React from "react";
import {
  Box,
  Button,
  Divider,
  Grid,
  Paper,
  Stack,
  Table,
  TableContainer,
  Typography
} from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import { amountInWords } from "./feesReceiptUtils";
import { ReceiptItems, ReceiptTerms, useReceiptSettings } from "./FeeReceiptBlocks";
import { columnsOf } from "./feeReceiptLayout";

const ORIGINAL = [["sl", "#"], ["feegroup", "Fee Group"], ["feeitem", "Fee Item"], ["amount", "Amount"], ["previousbalance", "Previous Balance"], ["paidamount", "Paid"], ["newbalance", "Balance"]];

const fmt = (value) => Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateText = (value) => value ? new Date(value).toLocaleDateString("en-IN") : "";

export default function CounterFee2ReceiptView({ receipt, institution, note }) {
  const settings = useReceiptSettings();
  if (!receipt) return null;
  const cols = columnsOf(settings, "counter", ORIGINAL);

  return (
    <Box>
      <Stack direction="row" justifyContent="flex-end" className="no-print" sx={{ mb: 1 }}>
        <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}><UiText text="Print Receipt"/></Button>
      </Stack>
      <Paper
        id="counter-fee-2-receipt"
        className="campus-receipt"
        sx={{
          p: 2.5,
          maxWidth: 900,
          mx: "auto",
          color: "#111",
          overflow: "hidden",
          "@media print": {
            boxShadow: "none",
            width: "190mm",
            maxWidth: "190mm",
            minHeight: "auto",
            p: "6mm"
          }
        }}
      >
        <style>{`
          @media print {
            body * { visibility: hidden; }
            #counter-fee-2-receipt, #counter-fee-2-receipt * { visibility: visible; }
            #counter-fee-2-receipt { position: absolute; left: 0; top: 0; }
            .no-print { display: none !important; }
            @page { size: A4; margin: 8mm; }
            #counter-fee-2-receipt table { page-break-inside: auto; }
            #counter-fee-2-receipt tr { page-break-inside: avoid; page-break-after: auto; }
          }
        `}</style>
        <Stack alignItems="center" spacing={0.5} sx={{ textAlign: "center", mb: 1 }}>
          {institution?.logolink && (
            <Box component="img" src={institution.logolink} alt="logo" sx={{ height: 72, objectFit: "contain" }} />
          )}
          <Typography variant="h5" fontWeight={900}>{institution?.institutionname || receipt.institution || "Institution"}</Typography>
          <Typography variant="body2">{institution?.address || ""}</Typography>
          <Typography variant="h6" fontWeight={900} sx={{ mt: 1 }}><UiText text="Counter Fee Receipt"/></Typography>
          {receipt.cancelled && <Typography color="error" fontWeight={900}><UiText text="CANCELLED —"/>{receipt.cancelreason}</Typography>}
        </Stack>

        <Divider sx={{ my: 1.5 }} />
        <Grid container spacing={1.2} sx={{ mb: 1.5 }}>
          <Grid item xs={12} sm={6}><Typography><b><UiText text={receipt.receiptno ? "Receipt No:" : "Transaction ID:"}/></b> {receipt.receiptno || receipt.transactionid}</Typography></Grid>
          <Grid item xs={12} sm={6}><Typography><b><UiText text="Payment Date:"/></b> {dateText(receipt.paiddate)}</Typography></Grid>
          <Grid item xs={12} sm={6}><Typography><b><UiText text="Reference No:"/></b> {receipt.referenceNumber || receipt.chequenumber || receipt.paydetails || "NA"}</Typography></Grid>
          <Grid item xs={12} sm={6}><Typography><b><UiText text="Mode:"/></b> {receipt.paymode || "NA"}</Typography></Grid>
          {receipt.chequenumber && <Grid item xs={12} sm={6}><Typography><b><UiText text="Cheque No:"/></b> {receipt.chequenumber}</Typography></Grid>}
          {receipt.paydetails && <Grid item xs={12} sm={6}><Typography><b><UiText text="Pay Details:"/></b> {receipt.paydetails}</Typography></Grid>}
        </Grid>

        <Box sx={{ border: "1px solid #d7dee8", borderRadius: 1, p: 1.5, mb: 1.5 }}>
          <Grid container spacing={1}>
            <Grid item xs={12} sm={6}><Typography><b><UiText text="Student:"/></b> {receipt.student}</Typography></Grid>
            <Grid item xs={12} sm={6}><Typography><b><UiText text="Reg No:"/></b> {receipt.regno}</Typography></Grid>
            <Grid item xs={12} sm={6}><Typography><b><UiText text="Email:"/></b> {receipt.email || "NA"}</Typography></Grid>
            <Grid item xs={12} sm={6}><Typography><b><UiText text="Phone:"/></b> {receipt.phone || "NA"}</Typography></Grid>
            <Grid item xs={12} sm={6}><Typography><b><UiText text="Program:"/></b> {receipt.program || "NA"} <UiText text={receipt.programcode ? `(${receipt.programcode})` : ""}/></Typography></Grid>
            <Grid item xs={12} sm={6}><Typography><b><UiText text="Academic Year:"/></b> {receipt.academicyear || "NA"}</Typography></Grid>
            {settings?.admissionyear && receipt.admissionyear && <Grid item xs={12} sm={6}><Typography><b>{settings.admissionyear}:</b> {receipt.admissionyear}</Typography></Grid>}
            <Grid item xs={12} sm={6}><Typography><b><UiText text="Regulation:"/></b> {receipt.regulation || "NA"}</Typography></Grid>
            <Grid item xs={12} sm={6}><Typography><b><UiText text="Semester:"/></b> {receipt.semester || "NA"} <UiText text={receipt.section ? ` | Section ${receipt.section}` : ""}/></Typography></Grid>
            <Grid item xs={12}><Typography><b><UiText text="Address:"/></b> {receipt.address || "NA"}</Typography></Grid>
          </Grid>
        </Box>

        <TableContainer
          component={Paper}
          variant="outlined"
          sx={{
            borderColor: "#c8d1de",
            boxShadow: "none",
            overflowX: "hidden",
            "@media print": {
              width: "100%",
              overflow: "visible"
            }
          }}
        >
          <Table
            size="small"
            sx={{
              tableLayout: "fixed",
              width: "100%",
              "& th": {
                backgroundColor: "#eef3f8",
                color: "#111",
                fontWeight: 900,
                border: "1px solid #c8d1de",
                fontSize: 12,
                lineHeight: 1.25,
                px: 0.75,
                py: 0.75
              },
              "& td": {
                color: "#111",
                border: "1px solid #d7dee8",
                fontSize: 12,
                lineHeight: 1.25,
                px: 0.75,
                py: 0.65,
                verticalAlign: "top",
                wordBreak: "break-word"
              },
              "@media print": {
                "& th, & td": {
                  fontSize: 10.5,
                  px: 0.45,
                  py: 0.45
                }
              }
            }}
          >
            <ReceiptItems cols={cols} items={receipt.items || []} paid="paidamount" total={receipt.totalpaid} />
          </Table>
        </TableContainer>

        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1.5 }}>
          <Typography variant="h6" fontWeight={900}><UiText text="Total Paid: Rs. "/>{fmt(receipt.totalpaid)}</Typography>
        </Stack>
        <Typography sx={{ mt: 0.75, fontWeight: 800 }}><UiText text="Amount in Words: "/>{amountInWords(receipt.totalpaid)}</Typography>

        {note?.note && (
          <Box sx={{ mt: 2, border: "1px solid #d7dee8", borderRadius: 1, p: 1.25 }}>
            <Typography fontWeight={900}><UiText text="Note"/></Typography>
            <Typography sx={{ whiteSpace: "pre-wrap" }}>{note.note}</Typography>
          </Box>
        )}

        <Grid container spacing={4} sx={{ mt: 4 }}>
          <Grid item xs={4}><Typography sx={{ borderTop: "1px solid #111", pt: 0.5, textAlign: "center" }}><UiText text="Prepared By"/></Typography></Grid>
          <Grid item xs={4}><Typography sx={{ borderTop: "1px solid #111", pt: 0.5, textAlign: "center" }}><UiText text="Checked By"/></Typography></Grid>
          <Grid item xs={4}><Typography sx={{ borderTop: "1px solid #111", pt: 0.5, textAlign: "center" }}><UiText text="Authorized Signatory"/></Typography></Grid>
        </Grid>
        <ReceiptTerms settings={settings} />
      </Paper>
    </Box>
  );
}
