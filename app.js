if ("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
document.getElementById("notify").addEventListener("click",async()=>{
 const el=document.getElementById("notifyStatus");
 if(!("Notification" in window)){el.textContent="This browser does not support notifications.";return;}
 const permission=await Notification.requestPermission();
 el.textContent=permission==="granted"?"Browser permission enabled. Background push still requires a configured push server.":"Notification permission was not granted.";
 if(permission==="granted") new Notification("ALIP AI TRADER",{body:"Notifications permission enabled. Live signal service is not connected yet."});
});