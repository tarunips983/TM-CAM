try{
 const u=JSON.parse(localStorage.loggedUser||"{}");
 if(localStorage.adminToken&&(u.smartOnly||!location.hash&&!location.search&&(u.role==="admin"||u.workspace)))location.replace("smart.html")
}catch{}
