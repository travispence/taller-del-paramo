// serve.mjs answers only on these two names. Anywhere else has no models to load.
if(!['127.0.0.1','localhost'].includes(location.hostname)){
  document.getElementById('online').hidden=false;
  for(const part of document.querySelectorAll('#main,header nav,footer,.skip'))part.remove();
}
