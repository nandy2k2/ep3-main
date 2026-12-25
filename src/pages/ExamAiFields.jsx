// AI provider and model for online examinations: Claude, OpenAI, Gemini or Ollama. Any model name can be typed. Keys come
// from AI configuration, Ollama servers from Ollama configuration.
import React from 'react';
import { Autocomplete, MenuItem, TextField } from '@mui/material';
export const AI_MODELS = { Claude: ['claude-sonnet-5-6', 'claude-haiku-5-5', 'claude-opus-5-6'], OpenAI: ['gpt-5', 'gpt-4.1', 'gpt-4o'], Gemini: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.7-flash'], Ollama: [] };
export const startAi = { provider: 'Gemini', model: AI_MODELS.Gemini[0], ollamaConfigId: '' };
export const aiErrors = v => (v.provider === 'Ollama' ? (v.ollamaConfigId ? {} : { ollamaConfigId: 'Choose the Ollama configuration' }) : /^[\w.:\-/]{2,120}$/.test(String(v.model || '').trim()) ? {} : { model: 'Choose or type the model' });
export default function ExamAiFields({ v, set, ollama = [], errors = {} }) {
  return <><TextField select size="small" label="AI provider" value={v.provider} onChange={e => set({ provider: e.target.value, model: AI_MODELS[e.target.value][0] || '' })} error={!!errors.provider} helperText={errors.provider}>{Object.keys(AI_MODELS).map(p => <MenuItem key={p} value={p}>{p}</MenuItem>)}</TextField>
    {v.provider === 'Ollama' ? <TextField select size="small" label="Ollama configuration *" value={v.ollamaConfigId} onChange={e => set({ ollamaConfigId: e.target.value })} error={!!errors.ollamaConfigId} helperText={errors.ollamaConfigId || (ollama.length ? '' : 'None is active. Add one in Ollama configuration')}>{ollama.map(o => <MenuItem key={o._id} value={o._id}>{o.name} ({o.model})</MenuItem>)}</TextField>
      : <Autocomplete freeSolo disableClearable size="small" options={AI_MODELS[v.provider]} filterOptions={x => x} inputValue={v.model} value={v.model} onInputChange={(_, x) => { if (x !== v.model) set({ model: x }); }} renderInput={p => <TextField {...p} label="Model *" error={!!errors.model} helperText={errors.model} />} />}</>;
}
