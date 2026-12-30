import React, { useEffect, useState } from 'react';
import { orderMenuTree as originalOrderMenuTree } from './menuOrder';
import {localizeMenu} from '../localization/menu';
import { applyMenuOrder, nodeLinks, nodeText } from '../utils/savedMenuOrder';
import { explicitRolePaths, roleMenuRules as orderedRoleRules } from '../utils/menuPresentation';
import { styled } from '@mui/material/styles';
import MuiAccordion from '@mui/material/Accordion';
import MuiAccordionSummary from '@mui/material/AccordionSummary';
import MuiAccordionDetails from '@mui/material/AccordionDetails';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import { Link as RouterLink } from 'react-router-dom';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PersonIcon from '@mui/icons-material/Person';
import SettingsIcon from '@mui/icons-material/Settings';
import BusinessIcon from '@mui/icons-material/Business';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import HostelIcon from '@mui/icons-material/Hotel';
import AssignmentIcon from '@mui/icons-material/Assignment';
import { Alert,Box,Button,LinearProgress,Skeleton,Typography} from '@mui/material';
import {loadEffectiveMenu} from '../utils/effectiveMenuAccess';
import AcUnitIcon from '@mui/icons-material/AcUnit';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AddTaskIcon from '@mui/icons-material/AddTask';
import AdjustIcon from '@mui/icons-material/Adjust';
import ApprovalIcon from '@mui/icons-material/Approval';
import AutoModeIcon from '@mui/icons-material/AutoMode';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import AutofpsSelectIcon from '@mui/icons-material/AutofpsSelect';
import BackupTableIcon from '@mui/icons-material/BackupTable';
import BathroomIcon from '@mui/icons-material/Bathroom';
import BalconyIcon from '@mui/icons-material/Balcony';
import BarChartIcon from '@mui/icons-material/BarChart';
import AvTimerIcon from '@mui/icons-material/AvTimer';
import Battery4BarIcon from '@mui/icons-material/Battery4Bar';
import BookIcon from '@mui/icons-material/Book';
import BrightnessHighIcon from '@mui/icons-material/BrightnessHigh';
import global1 from './global1';

import { menuitems } from './menufaculty';
import { menuitemshostel } from './menuhostel';
import { menuitemsexam } from './menuexam';
import { menuitemsall } from './menuall';
import { menuitemspurchase } from './menupurchase';

import { menuregistrar } from './menuregistrar';
import { menuhod } from './menuhod';
import { menuaccounts } from './menuaccounts';
import { menumanagement } from './menumanagement';
import { menubudget } from './menubudget';

const orderMenuTree=(tree,rules,role)=>applyMenuOrder(originalOrderMenuTree(tree,rules,role),rules.menuOrder);
const getlink=()=>{
  return '/eventlistwithcolid/' + global1.colid;
}




const Accordion = styled((props) => (
  <MuiAccordion disableGutters elevation={0} square {...props} />
))(({ theme }) => ({
  border: `1px solid ${theme.palette.divider}`,
  '&:not(:last-child)': {
    borderBottom: 0,
  },
  '&::before': {
    display: 'none',
  },
}));

const AccordionSummary = styled((props) => (
  <MuiAccordionSummary
    expandIcon={<ArrowDropDownIcon />}
    {...props}
  />
))(({ theme }) => ({
  backgroundColor:
    theme.palette.mode === 'dark'
      ? 'rgba(255, 255, 255, .05)'
      : 'rgba(0, 0, 0, .03)',
  flexDirection: 'row-reverse',
  '& .MuiAccordionSummary-expandIconWrapper.Mui-expanded': {
    transform: 'rotate(90deg)',
  },
  '& .MuiAccordionSummary-content': {
    marginLeft: theme.spacing(1),
    display: 'flex',
    alignItems: 'center',
  },
}));

const AccordionDetails = styled(MuiAccordionDetails)(({ theme }) => ({
  padding: theme.spacing(2),
  borderTop: '1px solid rgba(0, 0, 0, .125)',
}));

const normalizeMenuText = (value) => String(value || '').trim().toLowerCase();
const restrictIntegratedLms = (tree,rules,role) => {
  const allowed=explicitRolePaths(rules,role);
  const children=flattenChildren(tree.props.children).map(accordion=>{
    if(!React.isValidElement(accordion))return accordion;
    const parts=flattenChildren(accordion.props.children),group=getElementText(parts[0]).trim();
    if(normalizeMenuText(group)!=='integrated lms')return accordion;
    const details=filterNode(parts[1],group,new Set(),allowed,new Set(),new Set(),'',new Map(),new Map());
    return collectListItems(details).length?React.cloneElement(accordion,accordion.props,[parts[0],details]):null;
  });
  return React.cloneElement(tree,tree.props,children);
};
const applyUnrestrictedDisplayGroups = (tree, rules, role) => {
  const paths = new Set(collectListItems(tree).map(page => normalizeMenuText(page.path)));
  const groups = new Map();
  const effective = new Map(orderedRoleRules(rules, role).map(rule => [normalizeMenuText(rule.path), rule]));
  if (![...effective.values()].some(rule => rule.access === 'Allow' && (rule.groupdisplaytitle || (rule.groupname && rule.groupname !== rule.menugroup)))) return tree;
  for (const rule of effective.values()) if (rule.access === 'Allow') groups.set(normalizeMenuText(rule.path), rule.groupdisplaytitle || rule.groupname || rule.menugroup);
  const filtered = filterMenuTree(tree, new Set(), paths, new Set(), new Set(), new Map(), groups);
  const styles = flattenChildren(tree.props.children).filter(node => node.type === 'style');
  return React.cloneElement(filtered, filtered.props, [...styles, ...flattenChildren(filtered.props.children)]);
};

const flattenChildren = (children) => React.Children.toArray(children).filter(Boolean);

const getElementText = (node) => {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (!React.isValidElement(node)) {
    return '';
  }
  if (typeof node.props?.primary === 'string') {
    return node.props.primary;
  }
  return flattenChildren(node.props?.children).map(getElementText).filter(Boolean).join(' ');
};

const findFirstPrimary = (node) => {
  if (!React.isValidElement(node)) {
    return '';
  }
  if (typeof node.props?.primary === 'string') {
    return node.props.primary;
  }
  for (const child of flattenChildren(node.props?.children)) {
    const text = findFirstPrimary(child);
    if (text) return text;
  }
  return '';
};

const collectListItems = (node, pages = []) => {
  if (!React.isValidElement(node)) {
    return pages;
  }
  if (node.props?.to) {
    pages.push({
      title: findFirstPrimary(node),
      path: node.props.to
    });
  }
  flattenChildren(node.props?.children).forEach((child) => collectListItems(child, pages));
  return pages;
};

const hasMenuAccess = (group, page, allowedKeys, allowedPaths, deniedKeys, deniedPaths) => {
  const groupKey = normalizeMenuText(group);
  const titleKey = normalizeMenuText(page.title);
  const pathKey = normalizeMenuText(page.path);
  const groupTitleKey = `${groupKey}|${titleKey}`;
  if (['/temporary-access-request','/temporary-access-approvals'].includes(pathKey)) return true;

  if (pathKey === '/menusearch') {
    return normalizeMenuText(global1.role) !== 'student';
  }

  if (deniedKeys.has(groupTitleKey) || deniedPaths.has(pathKey)) {
    return false;
  }

  return allowedKeys.has(groupTitleKey) || allowedPaths.has(pathKey);
};

const getDisplayGroup = (group, page, displayGroupsByKey, displayGroupsByPath) => {
  const groupKey = normalizeMenuText(group);
  const titleKey = normalizeMenuText(page.title);
  const pathKey = normalizeMenuText(page.path);
  return displayGroupsByPath.get(pathKey) || displayGroupsByKey.get(`${groupKey}|${titleKey}`) || group;
};

const replaceSummaryTitle = (summary, groupName) => {
  if (!React.isValidElement(summary)) return summary;
  const children = flattenChildren(summary.props?.children).map((child) => {
    if (React.isValidElement(child) && child.type === Typography) {
      return React.cloneElement(child, child.props, groupName);
    }
    return child;
  });
  return React.cloneElement(summary, summary.props, children);
};

const filterNode = (node, group, allowedKeys, allowedPaths, deniedKeys, deniedPaths, displayGroup, displayGroupsByKey, displayGroupsByPath) => {
  if (!React.isValidElement(node)) {
    return node;
  }

  if (node.props?.to) {
    const page = {
      title: findFirstPrimary(node),
      path: node.props.to
    };
    if (!hasMenuAccess(group, page, allowedKeys, allowedPaths, deniedKeys, deniedPaths)) return null;
    if (displayGroup && getDisplayGroup(group, page, displayGroupsByKey, displayGroupsByPath) !== displayGroup) return null;
    return node;
  }

  const children = flattenChildren(node.props?.children)
    .map((child) => filterNode(child, group, allowedKeys, allowedPaths, deniedKeys, deniedPaths, displayGroup, displayGroupsByKey, displayGroupsByPath))
    .filter(Boolean);

  return React.cloneElement(node, node.props, children);
};

const mergeAccordionDetails = (detailsList) => {
  const firstDetails = detailsList[0];
  if (!React.isValidElement(firstDetails)) return firstDetails;
  const mergedChildren = detailsList.flatMap((details) => flattenChildren(details.props?.children));
  const seen=new Set();
  const deduplicate=node=>{
    if(!React.isValidElement(node))return node;
    if(node.props.to){const path=typeof node.props.to==='string'?node.props.to:node.props.to.pathname;if(seen.has(path))return null;seen.add(path);return node;}
    return React.cloneElement(node,node.props,flattenChildren(node.props.children).map(deduplicate).filter(Boolean));
  };
  return React.cloneElement(firstDetails, firstDetails.props, mergedChildren.map(deduplicate).filter(Boolean));
};

const filterMenuTree = (menuTree, allowedKeys, allowedPaths, deniedKeys, deniedPaths, displayGroupsByKey, displayGroupsByPath) => {
  if (!React.isValidElement(menuTree)) {
    return menuTree;
  }

  const groupedAccordions = new Map();
  flattenChildren(menuTree.props?.children)
    .forEach((accordion) => {
      if (!React.isValidElement(accordion)) {
        return;
      }

      const accordionChildren = flattenChildren(accordion.props?.children);
      const summary = accordionChildren[0];
      const details = accordionChildren[1];
      const group = getElementText(summary).trim();
      const filteredDetails = filterNode(details, group, allowedKeys, allowedPaths, deniedKeys, deniedPaths, "", displayGroupsByKey, displayGroupsByPath);
      const visiblePages = collectListItems(filteredDetails);

      if (!visiblePages.length) {
        return;
      }

      const displayGroups = Array.from(new Set(visiblePages.map((page) => getDisplayGroup(group, page, displayGroupsByKey, displayGroupsByPath))));
      displayGroups.forEach((displayGroup) => {
        const groupDetails = filterNode(details, group, allowedKeys, allowedPaths, deniedKeys, deniedPaths, displayGroup, displayGroupsByKey, displayGroupsByPath);
        if (!groupedAccordions.has(displayGroup)) {
          groupedAccordions.set(displayGroup, { accordion, summary, detailsList: [] });
        }
        groupedAccordions.get(displayGroup).detailsList.push(groupDetails);
      });
    });

  const accordions = Array.from(groupedAccordions.entries()).map(([displayGroup, item]) => (
    React.cloneElement(
      item.accordion,
      { ...item.accordion.props, key: displayGroup },
      [replaceSummaryTitle(item.summary, displayGroup), mergeAccordionDetails(item.detailsList)]
    )
  ));

  return React.cloneElement(menuTree, menuTree.props, accordions);
};

const allRoleMenuStorageKey = 'campus_all_role_active_menu_group';
const allRoleCommonGroups = new Set([
  'additional access',
  'help',
  'dashboard',
  'ai help',
  'quick setup wizard',
  'ai coding',
  'ai training',
  'task new',
  'settings'
]);

const allRoleHiddenGroups = new Set([
  'patient management',
  'patient admission',
  'bed management',
  'mrd hospital',
  'hospital billing',
  'patient counseling',
  'patient counselling',
  'hospital food',
  'merit list gj',
  'class and attendance',
  'breakout rooms',
  'leave old',
  'academics and regulations',
  'regulation'
]);

const filterAllRoleMenuTree = (menuTree, selectedGroup) => {
  if (!React.isValidElement(menuTree)) {
    return menuTree;
  }

  const selectedKey = normalizeMenuText(selectedGroup);
  const billingOnly = String(global1.subscriptiondeactivated || '').trim().toLowerCase() === 'yes';
  const accordions = flattenChildren(menuTree.props?.children).filter((accordion) => {
    if (!React.isValidElement(accordion)) return false;
    if (accordion.type === 'style') return true;
    const summary = flattenChildren(accordion.props?.children)[0];
    const group = normalizeMenuText(getElementText(summary));
    if (billingOnly) return group === 'billing';
    if (allRoleHiddenGroups.has(group)) return false;
    if (!selectedKey) return true;
    return allRoleCommonGroups.has(group) || group === selectedKey;
  });

  return React.cloneElement(menuTree, menuTree.props, accordions);
};

// The menu a role sees, before translation.
function buildRoleMenu(role, rules, selectedGroup = '') {
  const normalizedRole = normalizeMenuText(role);
  if (normalizedRole === 'all') {
    return orderMenuTree(applyUnrestrictedDisplayGroups(filterAllRoleMenuTree(menuitemsall(), selectedGroup), rules, role), rules, role);
  }

  if (normalizedRole === 'admin') {
    return orderMenuTree(applyUnrestrictedDisplayGroups(restrictIntegratedLms(menuitemsall(),rules,role), rules, role), rules, role);
  }

  const { allowedKeys, allowedPaths, deniedKeys, deniedPaths, displayGroupsByKey, displayGroupsByPath } = orderedRoleRules(rules, role).reduce((acc, rule) => {
    const ruleRole = normalizeMenuText(rule.role);
    if (ruleRole !== normalizedRole && ruleRole !== 'all') {
      return acc;
    }

    const key = `${normalizeMenuText(rule.menugroup)}|${normalizeMenuText(rule.title)}`;
    const path = normalizeMenuText(rule.path);
    const displayGroup = rule.groupdisplaytitle || rule.groupname || rule.menugroup;

    if (normalizeMenuText(rule.access) === 'allow') {
      acc.allowedKeys.add(key);
      acc.allowedPaths.add(path);
      acc.displayGroupsByKey.set(key, displayGroup);
      acc.displayGroupsByPath.set(path, displayGroup);
    } else {
      acc.deniedKeys.add(key);
      acc.deniedPaths.add(path);
    }
    return acc;
  }, {
    allowedKeys: new Set(),
    allowedPaths: new Set(),
    deniedKeys: new Set(),
    deniedPaths: new Set(),
    displayGroupsByKey: new Map(),
    displayGroupsByPath: new Map()
  });

  return orderMenuTree(filterMenuTree(
    menuitemsall(),
    allowedKeys,
    allowedPaths,
    deniedKeys,
    deniedPaths,
    displayGroupsByKey,
    displayGroupsByPath
  ), rules, role);
}

// Its groups and pages in the order they are drawn, for User management dashboard > role > Menu order.
export function roleMenuGroups(role, rules) {
  const groups = new Map();
  for (const node of flattenChildren(buildRoleMenu(role, rules).props.children)) {
    const pages = nodeLinks(node), name = nodeText(flattenChildren(node.props?.children)[0]).trim();
    if (!pages.length || !name) continue;
    if (!groups.has(name)) groups.set(name, { name, pages: [] });
    const own = groups.get(name).pages;
    for (const page of pages) if (!own.some(p => p.path === page.path)) own.push(page);
  }
  return [...groups.values()];
}

const MenuCas1FilteredTree = () => {
  const role = global1.role || '';
  const normalizedRole = normalizeMenuText(role);
  const [rules, setRules] = useState([]);
  const [menuLoading,setMenuLoading]=useState(true);
  const [menuError,setMenuError]=useState(false);
  const [retry,setRetry]=useState(0);

  useEffect(() => {
    if(normalizedRole==='sysadmin'){setRules([]);setMenuLoading(false);setMenuError(false);return;}
    let active=true;
    let pending=false;
    setMenuLoading(true);setMenuError(false);
    const loadRules = async () => {
      if(pending)return;
      pending=true;
      try {
        const data=await loadEffectiveMenu();
        if(active){setRules(data);setMenuError(false);}
      } catch (err) {
        if(active){setRules([]);setMenuError(true);}
      } finally {
        pending=false;
        if(active)setMenuLoading(false);
      }
    };

    loadRules();
    const timer=setInterval(loadRules,30000);
    window.addEventListener('focus',loadRules);
    window.addEventListener('campus-menu-access-updated',loadRules);
    return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',loadRules);window.removeEventListener('campus-menu-access-updated',loadRules);};
  }, [normalizedRole,retry]);

  if(normalizedRole==='sysadmin')return localizeMenu(menuitemsall());
  if(menuLoading)return <Box role="status" aria-live="polite" sx={{p:2}}>
    <Typography variant="body2" sx={{mb:1}}>Loading menu…</Typography><LinearProgress/>
    {Array.from({length:7},(_,index)=><Skeleton key={index} height={42} sx={{mt:1}}/>)}
  </Box>;
  if(menuError)return <Box sx={{p:1}}><Alert severity="error">Unable to load menu.</Alert><Button onClick={()=>setRetry(value=>value+1)}>Retry</Button></Box>;

  const selectedGroup = (() => {
    if (normalizedRole !== 'all') return '';
    try {
      return localStorage.getItem(allRoleMenuStorageKey) || '';
    } catch {
      return '';
    }
  })();
  return localizeMenu(buildRoleMenu(role, rules, selectedGroup), rules);
};

export function mainListItems({ open }) {
  return (
    <div className="menucas1-menu-wrap" style={{width: '100%', fontSize:10}}>
      <style>
        {`
          .menucas1-menu-wrap .MuiListItem-root {
            align-items: flex-start;
          }

          .menucas1-menu-wrap .MuiListItemIcon-root {
            min-width: 36px;
            margin-top: 4px;
          }

          .menucas1-menu-wrap .MuiListItemText-root {
            min-width: 0;
            margin-top: 6px;
            margin-bottom: 6px;
          }

          .menucas1-menu-wrap .MuiListItemText-primary {
            white-space: normal;
            overflow-wrap: anywhere;
            word-break: break-word;
            line-height: 1.25;
          }
        `}
      </style>
     
  
      {/* {content} */}

      <MenuCas1FilteredTree />


      
      
     

      {/* <Accordion>
        <AccordionSummary aria-controls="panel3-content" id="panel3-header">
          <BusinessIcon sx={{ marginRight: 1 }} />
          {open && <Typography>Campus Management</Typography>}
        </AccordionSummary>
        <AccordionDetails>
          <ListItem button component={RouterLink} to="/departments">
            <ListItemIcon>
              <BusinessIcon />
            </ListItemIcon>
            {open && <ListItemText primary="Departments" />}
          </ListItem>
          <ListItem button component={RouterLink} to="/courses">
            <ListItemIcon>
              <LocalOfferIcon />
            </ListItemIcon>
            {open && <ListItemText primary="Courses" />}
          </ListItem>
        </AccordionDetails>
      </Accordion> */}

      {/* <Accordion>
        <AccordionSummary aria-controls="panel4-content" id="panel4-header">
          <HostelIcon sx={{ marginRight: 1 }} />
          {open && <Typography>Hostel Management</Typography>}
        </AccordionSummary>
        <AccordionDetails>
          <ListItem button component={RouterLink} to="/hostel-room">
            <ListItemIcon>
              <HostelIcon />
            </ListItemIcon>
            {open && <ListItemText primary="Hostel Room" />}
          </ListItem>
          <ListItem button component={RouterLink} to="/hostel-room-types">
            <ListItemIcon>
              <HostelIcon />
            </ListItemIcon>
            {open && <ListItemText primary="Hostel Room Types" />}
          </ListItem>
        </AccordionDetails>
      </Accordion> */}
    </div>
  );
}

export function secondaryListItems({ open }) {
  return (
    <div>
      <ListSubheader inset>Saved reports</ListSubheader>
      <ListItem button>
        <ListItemIcon>
          <AssignmentIcon />
        </ListItemIcon>
        {open && <ListItemText primary="Current month" />}
      </ListItem>
      <ListItem button>
        <ListItemIcon>
          <AssignmentIcon />
        </ListItemIcon>
        {open && <ListItemText primary="Last quarter" />}
      </ListItem>
      <ListItem button>
        <ListItemIcon>
          <AssignmentIcon />
        </ListItemIcon>
        {open && <ListItemText primary="Year-end sale" />}
      </ListItem>
    </div>
  );
}
