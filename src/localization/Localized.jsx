import React,{useMemo} from 'react';
import {useTranslation} from 'react-i18next';
import {i18n,translateUi} from './index';
import {useAdditionalTranslation} from './cloud';
export function useUiLocale(){useTranslation(undefined,{i18n});useAdditionalTranslation();}
export function UiText({text}){useTranslation(undefined,{i18n});useAdditionalTranslation();return <>{translateUi(text)}</>;}
export function UiTemplate({template,values}){
 useUiLocale();const translated=translateUi(template);
 return <>{translated.replace(/__ARG_(\d+)__/g,(_,index)=>String(values[Number(index)]??''))}</>;
}
// Only explicit presentation props are translated, never value, IDs or event handlers.
const Localized=React.forwardRef(function Localized({element,fields=[],...injected},ref){
 useTranslation(undefined,{i18n});
 const additional=useAdditionalTranslation();
 const columns=element.props.columns,language=i18n.language;
 const isDataGridColumns=Array.isArray(columns)&&columns.every(column=>column&&typeof column==='object'&&typeof column.field==='string');
 const translatedColumns=useMemo(()=>isDataGridColumns?columns.map(column=>({...column,headerName:translateUi(column.headerName)})):columns,[columns,isDataGridColumns,language,additional.revision]);
 const props=Object.fromEntries(fields.filter(field=>field!=='columns').map(field=>[field,translateUi(element.props[field])]));
 if(fields.includes('columns')&&isDataGridColumns){props.columns=translatedColumns;props.localeText={noRowsLabel:translateUi('No rows'),noResultsOverlayLabel:translateUi('No matching records'),toolbarColumns:translateUi('Columns'),toolbarDensity:translateUi('Density'),toolbarFilters:translateUi('Filters'),toolbarExport:translateUi('Export'),...element.props.localeText};}
 return React.cloneElement(element,{...injected,...props,...(ref?{ref}:{})});
});
export default Localized;
