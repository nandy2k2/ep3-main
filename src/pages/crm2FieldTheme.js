// Shared look for text boxes, dropdowns and date fields on CRM 2 lead screens (lead portal, lead edit / add lead).
// Apply with <FieldTheme> (merges into the current MUI theme) inside a container that has `inputScope` in its sx.
import React, { useMemo } from 'react';
import { ThemeProvider, useTheme } from '@mui/material/styles';

const INK = '#0f172a', MUTED = '#64748b', LINE = '#e6eaf2';
export const FONT = '"Inter", "SF Pro Text", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const FOCUS_RING = '0 0 0 4px rgba(99,102,241,.16)';
const POPUP = { fontFamily: FONT, mt: 0.75, borderRadius: 14, border: `1px solid ${LINE}`, boxShadow: '0 20px 44px -18px rgba(15,23,42,.35), 0 4px 10px -6px rgba(15,23,42,.12)' };
const OPTION = {
  fontFamily: FONT, fontSize: 14.5, borderRadius: 9, margin: '2px 6px', padding: '9px 12px', minHeight: 'auto',
  '&.Mui-focused, &:hover': { backgroundColor: '#f1f5ff' },
  '&[aria-selected="true"], &.Mui-selected': { backgroundColor: '#e0e7ff !important', color: '#3730a3', fontWeight: 650 }
};
// Shared look for every text box, dropdown and date field in the portal (also used inside the CRM components it hosts).
export const INPUT_COMPONENTS = {
  MuiOutlinedInput: { styleOverrides: {
    root: {
      fontFamily: FONT, fontSize: 15, fontWeight: 500, color: INK, borderRadius: 12, backgroundColor: '#f8fafc',
      transition: 'background-color .15s, box-shadow .15s',
      '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0', borderWidth: 1.5, transition: 'border-color .15s', '& legend': { fontFamily: FONT, fontWeight: 650 } },
      '&:hover': { backgroundColor: '#fff' },
      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#a5b4fc' },
      '&.Mui-focused': { backgroundColor: '#fff', boxShadow: FOCUS_RING },
      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#6366f1', borderWidth: 1.5 },
      '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: '#f87171' },
      '&.Mui-error.Mui-focused': { boxShadow: '0 0 0 4px rgba(239,68,68,.14)' },
      '&.Mui-disabled': { backgroundColor: '#f1f5f9' },
      '&.Mui-disabled .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0', borderStyle: 'dashed' },
      '& .MuiInputAdornment-root .MuiSvgIcon-root': { color: '#94a3b8' },
      '&.Mui-focused .MuiInputAdornment-root .MuiSvgIcon-root': { color: '#6366f1' }
    },
    // '&&' outranks the app's global input[type="text"] padding while keeping MUI's adornment spacing.
    input: ({ ownerState }) => ({
      ...(!ownerState.multiline && { '&&': {
        boxSizing: 'content-box', margin: 0,
        paddingTop: ownerState.size === 'small' ? 10 : 14, paddingBottom: ownerState.size === 'small' ? 10 : 14,
        paddingLeft: ownerState.startAdornment ? 0 : 14, paddingRight: ownerState.endAdornment ? 0 : 14
      } }),
      '&::placeholder': { color: '#94a3b8', opacity: 1 },
      '&[type=number]': { MozAppearance: 'textfield' },
      '&[type=number]::-webkit-outer-spin-button, &[type=number]::-webkit-inner-spin-button': { WebkitAppearance: 'none', margin: 0 },
      '&::-webkit-calendar-picker-indicator': { cursor: 'pointer', opacity: 0.55, borderRadius: 6, padding: 4, '&:hover': { opacity: 1, backgroundColor: '#eef2ff' } },
      '&:-webkit-autofill': { WebkitBoxShadow: '0 0 0 100px #fff inset', WebkitTextFillColor: INK, borderRadius: 'inherit' }
    }),
    multiline: { padding: 0, '& textarea': { padding: '10px 14px' } }
  } },
  MuiInputLabel: { styleOverrides: {
    root: { fontFamily: FONT, color: MUTED, fontWeight: 500, '&.Mui-focused': { color: '#4f46e5' }, '&.Mui-error': { color: '#dc2626' } },
    shrink: { fontWeight: 650, color: '#475569' },
    sizeSmall: { '&:not(.MuiInputLabel-shrink)': { transform: 'translate(14px, 11px) scale(1)' } },
    outlined: { '&:not(.MuiInputLabel-sizeSmall):not(.MuiInputLabel-shrink)': { transform: 'translate(14px, 15px) scale(1)' } },
    asterisk: { color: '#ef4444' }
  } },
  MuiFormHelperText: { styleOverrides: { root: { fontFamily: FONT, marginLeft: 4, marginRight: 4, fontSize: 12.5 } } },
  MuiAutocomplete: {
    defaultProps: { autoHighlight: true },
    styleOverrides: {
      inputRoot: { '&.MuiInputBase-sizeSmall': { paddingTop: 7.5, paddingBottom: 7.5, paddingLeft: 6 }, '&:not(.MuiInputBase-sizeSmall)': { paddingTop: 6.5, paddingBottom: 6.5 } },
      paper: POPUP,
      listbox: { padding: '6px 0', '& .MuiAutocomplete-option': OPTION },
      option: OPTION,
      noOptions: { fontFamily: FONT, color: MUTED, fontSize: 14 },
      loading: { fontFamily: FONT, color: MUTED, fontSize: 14 },
      popupIndicator: { color: '#94a3b8', '&:hover': { backgroundColor: '#eef2ff', color: '#4f46e5' } },
      clearIndicator: { color: '#94a3b8' },
      tag: { borderRadius: 8, backgroundColor: '#eef2ff', color: '#3730a3', fontWeight: 600 }
    }
  },
  MuiSelect: { styleOverrides: { icon: { color: '#94a3b8' } } },
  MuiMenu: { styleOverrides: { paper: POPUP, list: { padding: '6px 0' } } },
  MuiMenuItem: { styleOverrides: { root: OPTION } },
  MuiCheckbox: { styleOverrides: { root: { color: '#cbd5e1', '&.Mui-checked': { color: '#4f46e5' } } } }
};

// The app's global stylesheet adds padding/margins to every input[type=text]; this undoes it inside the container.
export const inputScope = { '& .MuiInputBase-root input, & .MuiInputBase-root textarea': { margin: 0 }, '& .MuiInputBase-input': { boxSizing: 'content-box' } };

export function FieldTheme({ children }) {
  const outer = useTheme();
  const theme = useMemo(() => ({ ...outer, components: { ...outer.components, ...INPUT_COMPONENTS } }), [outer]);
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
