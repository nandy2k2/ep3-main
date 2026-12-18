import React,{useEffect,useState} from "react";
import {createPortal} from "react-dom";
import {useLocation} from "react-router-dom";
import global1 from "./global1";
import {NotificationBell} from "./UserNotifications";

export default function GlobalNotificationHost(){
  const location=useLocation();
  const [host,setHost]=useState(null);
  const eligible=!!global1.token&&String(global1.role||"").trim().toLowerCase()!=="student"
    &&location.pathname!=="/"&&!/\/(login|lead-login|signin)(\/|$)/i.test(location.pathname)
    &&new URLSearchParams(location.search).get("embedded")!=="1";
  useEffect(()=>{
    if(!eligible){setHost(null);return;}
    let frame;
    const mount=document.createElement("div");
    mount.dataset.notificationHost="true";
    mount.style.cssText="display:flex;align-items:center;flex:0 0 auto;margin-left:8px;color:inherit";
    const find=()=>{
      frame=null;
      const toolbars=[...document.querySelectorAll(".MuiAppBar-root .MuiToolbar-root")];
      const toolbar=toolbars.find(node=>{
        const rect=node.getBoundingClientRect(),style=getComputedStyle(node);
        return rect.width>0&&rect.height>0&&style.visibility!=="hidden"&&style.display!=="none";
      });
      if(toolbar&&mount.parentElement!==toolbar){toolbar.appendChild(mount);setHost(mount);}
      else if(!toolbar&&mount.isConnected){mount.remove();setHost(null);}
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(find);};
    const observer=new MutationObserver(schedule);
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","style"]});
    window.addEventListener("resize",schedule);
    find();
    return()=>{observer.disconnect();window.removeEventListener("resize",schedule);if(frame)cancelAnimationFrame(frame);mount.remove();};
  },[eligible,location.pathname,location.search]);
  return eligible&&host?createPortal(<NotificationBell/>,host):null;
}
