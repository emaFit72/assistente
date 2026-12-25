// Google torna qui con il permesso temporaneo: lo passa all'app e si chiude.
{
const p = new URLSearchParams(location.hash.slice(1) || location.search.slice(1)), c = new BroadcastChannel('assistente-collega'), state = p.get('state');
history.replaceState(null, '', location.pathname);
c.onmessage = ({ data }) => { if (data?.ricevuto === state) { document.getElementById('t').textContent = 'Fatto. Puoi chiudere questa finestra e tornare all\'app.'; window.close(); } };
c.postMessage({ state, access_token: p.get('access_token'), expires_in: p.get('expires_in'), error: p.get('error') });
setTimeout(() => { const t = document.getElementById('t'); if (t.textContent.startsWith('Coll')) t.textContent = 'L\'app non ha risposto. Torna all\'app e riprova.'; }, 4000);
}
