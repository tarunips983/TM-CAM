window.API = "https://nttps-backend.onrender.com";
window.tmRequest = async function(path, options = {}) {
  const headers = new Headers(options.headers);
  const token = localStorage.getItem("adminToken");
  if (token) headers.set("Authorization", "Bearer " + token);
  const response = await fetch(window.API + path, {...options,headers,signal:options.signal || AbortSignal.timeout(85000)});
  if (response.status === 401) {
    ["adminToken","loggedUser","isAdmin","rememberToken"].forEach(key => localStorage.removeItem(key));
    location.assign(location.pathname.endsWith("/smart.html")?"login.html?redirect=smart.html":"login.html?redirect=index.html");
    throw new Error("Your session expired.");
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error=new Error(data.message || data.error || "The service could not complete this request.");
    error.status=response.status;
    error.uncertain=response.status>=500||response.status===408;
    throw error;
  }
  return response;
};
