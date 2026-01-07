// Simple hash-based SPA router and event app logic
const appEl = document.getElementById('app');
const cartKey = 'ea_cart_v1';
const usersKey = 'ea_users_v1';
const sessionKey = 'ea_session_v1';
function cartStorageKeyForUser(u){ return u? `ea_cart_user_${u.id}` : cartKey }

function getCart(){
  const key = cartStorageKeyForUser(getCurrentUser());
  try{return JSON.parse(localStorage.getItem(key)||'[]')}catch(e){return[]}
}

function saveCart(c){
  const key = cartStorageKeyForUser(getCurrentUser());
  try{localStorage.setItem(key,JSON.stringify(c));}catch(e){}
}

function updateCartLink(){const cart=getCart();const el=document.getElementById('cart-link'); if(el) el.textContent=`Cart (${cart.length})`}

function navTo(hash){location.hash=hash}

function renderHome(){appEl.innerHTML = `
  <h1>Welcome to EventApp</h1>
  <p>Discover and create events — demo built with HTML, CSS and JS.</p>
  <div class="toolbar"><button class="btn" onclick="navTo('#events')">Browse Events</button></div>
`}

// --- Users / Session helpers ---
function loadUsers(){try{return JSON.parse(localStorage.getItem(usersKey))||[]}catch(e){return[]}}
function saveUsers(u){localStorage.setItem(usersKey,JSON.stringify(u))}
function getCurrentUser(){try{return JSON.parse(localStorage.getItem(sessionKey))}catch(e){return null}}
function setCurrentUser(u){localStorage.setItem(sessionKey,JSON.stringify(u))}
function clearCurrentUser(){localStorage.removeItem(sessionKey)}

function updateAuthLinks(){
  const cur = getCurrentUser();
  const auth = document.getElementById('auth-link');
  const signup = document.getElementById('signup-link');
  const createLink = document.getElementById('create-link');
  const usersLink = document.getElementById('users-link');
  if(!auth || !signup) return;
  if(cur){
    auth.textContent = cur.name || cur.email;
    auth.href = '#';
    auth.onclick = (e)=>{e.preventDefault(); navTo(cur.role==='organizer'?'#dashboard':'#events')};
    signup.textContent = 'Logout';
    signup.href = '#';
    signup.onclick = (e)=>{e.preventDefault(); logout();};
    // Show/hide create and users links
    if(createLink) createLink.style.display = (cur.role==='organizer')? 'inline' : 'none';
    if(usersLink) usersLink.style.display = (cur.role==='organizer')? 'inline' : 'none';
  } else {
    auth.textContent = 'Login'; auth.href = '#login'; auth.onclick = null;
    signup.textContent = 'Sign up'; signup.href = '#signup'; signup.onclick = null;
    if(createLink) createLink.style.display = 'none';
    if(usersLink) usersLink.style.display = 'none';
  }
}

function logout(){clearCurrentUser(); updateAuthLinks(); navTo('#home');}

function renderSignup(){
  appEl.innerHTML = `
    <div class="auth-card">
      <div class="auth-switch"><a href="#signup" class="active">Sign up</a><a href="#login">Login</a></div>
      <h2>Create an account</h2>
      <form id="signup-form">
        <div class="form-row"><input id="su-name" class="input" placeholder="Full name" required></div>
        <div class="form-row"><input id="su-email" class="input" type="email" placeholder="Email" required></div>
        <div class="form-row"><input id="su-password" class="input" type="password" placeholder="Password" required></div>
        <div class="form-row"><select id="su-role" class="input"><option value="attendee">Attendee</option><option value="organizer">Organizer</option></select></div>
        <div><button class="btn">Sign up</button> <button type="button" class="btn secondary" id="su-cancel">Cancel</button></div>
      </form>
    </div>
  `;
  document.getElementById('su-cancel').addEventListener('click',()=>navTo('#home'));
  document.getElementById('signup-form').addEventListener('submit',async e=>{
    e.preventDefault();
    const name = document.getElementById('su-name').value.trim();
    const email = document.getElementById('su-email').value.trim().toLowerCase();
    const password = document.getElementById('su-password').value;
    const role = document.getElementById('su-role').value;

    // LocalStorage-only signup
    const users = loadUsers();
    if(users.find(u=>u.email===email)){alert('An account with that email already exists');return}
    const id = users.length?Math.max(...users.map(u=>u.id))+1:1;
    const user = {id,name,email,password,role};
    users.push(user); saveUsers(users); setCurrentUser({id,name,email,role}); updateAuthLinks();
    if(role==='organizer') navTo('#dashboard'); else navTo('#events');
  });
}

function renderLogin(){
  appEl.innerHTML = `
    <div class="auth-card">
      <div class="auth-switch"><a href="#signup">Sign up</a><a href="#login" class="active">Login</a></div>
      <h2>Sign in</h2>
      <form id="login-form">
        <div class="form-row"><input id="li-email" class="input" type="email" placeholder="Email" required></div>
        <div class="form-row"><input id="li-password" class="input" type="password" placeholder="Password" required></div>
        <div><button class="btn">Login</button> <button type="button" class="btn secondary" id="li-cancel">Cancel</button></div>
      </form>
    </div>
  `;
  document.getElementById('li-cancel').addEventListener('click',()=>navTo('#home'));
  document.getElementById('login-form').addEventListener('submit',e=>{
    e.preventDefault();
    const email = document.getElementById('li-email').value.trim().toLowerCase();
    const password = document.getElementById('li-password').value;
    const users = loadUsers();
    const user = users.find(u=>u.email===email && u.password===password);
    if(!user){alert('Invalid credentials');return}
    setCurrentUser({id:user.id,name:user.name,email:user.email,role:user.role}); updateAuthLinks();
    if(user.role==='organizer') navTo('#dashboard'); else navTo('#events');
  });
}

function renderEvents(){
  const events = loadEvents();
  appEl.innerHTML = `
    <div class="row toolbar">
      <input id="q" class="search input" placeholder="Search events">
      <select id="filter" class="input" style="width:160px">
        <option value="all">All price</option>
        <option value="free">Free</option>
        <option value="paid">Paid</option>
      </select>
      <button class="btn" id="new-search">Search</button>
    </div>
    <div id="list" class="event-grid"></div>
  `;

  function showList(list){
    const listEl = document.getElementById('list');
    if(list.length===0){listEl.innerHTML='<p>No events found.</p>';return}
    listEl.innerHTML = list.map(ev=>renderEventCard(ev)).join('');

    listEl.querySelectorAll('[data-id]').forEach(b=>b.addEventListener('click',e=>{
      const id=e.currentTarget.getAttribute('data-id');
      const ev = events.find(x=>String(x.id)===String(id));
      if(ev) renderEventModal(ev);
    }));
    listEl.querySelectorAll('[data-buy]').forEach(b=>b.addEventListener('click',e=>{
      const id=Number(e.currentTarget.getAttribute('data-buy'));
      const ev = events.find(x=>x.id===id); if(!ev) return;
      const cart = getCart(); cart.push(ev); saveCart(cart); updateCartLink(); alert('Added to cart');
    }));
  }

  showList(events);

  document.getElementById('new-search').addEventListener('click',()=>{
    const q = document.getElementById('q').value.toLowerCase();
    const f = document.getElementById('filter').value;
    let res = events.filter(ev => ev.title.toLowerCase().includes(q) || ev.description.toLowerCase().includes(q) || ev.location.toLowerCase().includes(q));
    if(f==='free') res = res.filter(e=>e.price===0);
    if(f==='paid') res = res.filter(e=>e.price>0);
    showList(res);
  });
}

function renderEventModal(ev){
  const root = document.getElementById('modal-root') || document.body;
  // remove existing
  const existing = document.querySelector('.ea-modal-overlay'); if(existing) existing.remove();
  const overlay = document.createElement('div'); overlay.className = 'ea-modal-overlay';
  overlay.innerHTML = `
    <div class="ea-modal" role="dialog" aria-modal="true" aria-label="Event details">
      <div style="display:flex;gap:12px;align-items:flex-start">
        <img src="${ev.image||'https://picsum.photos/600/400'}" alt="${ev.title}" style="width:140px;height:100px;object-fit:cover;border-radius:8px;margin-right:12px">
        <div style="flex:1">
          <div style="display:flex;justify-content:space-between;align-items:start;gap:12px">
            <div>
              <h2>${ev.title}</h2>
              <div class="meta muted">${ev.date} • ${ev.location}</div>
            </div>
            <button class="close" aria-label="Close">×</button>
          </div>
          <p style="margin-top:12px">${ev.description}</p>
        </div>
      <div style="display:flex;gap:8px;margin-top:12px">
        <button class="btn" id="modal-add">Add to Cart</button>
        <button class="btn secondary" id="modal-close">Close</button>
      </div>
    </div>
  `;
  root.appendChild(overlay);

  function close(){overlay.remove();}
  overlay.querySelector('.close').addEventListener('click',close);
  overlay.querySelector('#modal-close').addEventListener('click',close);
  overlay.addEventListener('click',e=>{if(e.target===overlay) close();});
  overlay.querySelector('#modal-add').addEventListener('click',()=>{const cart=getCart();cart.push(ev);saveCart(cart);updateCartLink();alert('Added to cart');close();});
  // keyboard close
  function onKey(e){if(e.key==='Escape'){close();window.removeEventListener('keydown',onKey);}}
  window.addEventListener('keydown',onKey);
}

function updateActiveNav(){
  const hash = '#'+(location.hash.replace(/^#/,'')||'home').split('/')[0];
  document.querySelectorAll('.main-nav a').forEach(a=>{ if(a.getAttribute('href')===hash) a.classList.add('active'); else a.classList.remove('active'); });
}

// --- Component helpers ---
function renderEventCard(ev){
  return `
    <div class="card event-card">
      <img class="event-thumb" src="${ev.image||'https://picsum.photos/600/400'}" alt="${ev.title}" />
      <div class="card-body">
        <div class="event-meta">${ev.date} • ${ev.location}</div>
        <h4>${ev.title}</h4>
        <div class="muted">${ev.description}</div>
        <div class="event-actions">
          <button class="btn" data-id="${ev.id}">View</button>
          <button class="btn secondary" data-buy="${ev.id}">${ev.price?('$'+ev.price):'Free'}</button>
        </div>
      </div>
    </div>
  `;
}

function renderEventDetail(id){
  const events = loadEvents();
  const ev = events.find(e=>String(e.id)===String(id));
  if(!ev){appEl.innerHTML='<p>Event not found.</p>';return}
  appEl.innerHTML = `
    <div class="card">
      <div class="meta">${ev.date} • ${ev.location}</div>
      <h2>${ev.title}</h2>
      <p>${ev.description}</p>
      <p><strong>Price:</strong> ${ev.price?('$'+ev.price):'Free'}</p>
      <div style="margin-top:12px">
        <button class="btn" id="add-cart">Add to Cart</button>
        <button class="btn secondary" id="back">Back</button>
      </div>
    </div>
  `;
  document.getElementById('back').addEventListener('click',()=>navTo('#events'));
  document.getElementById('add-cart').addEventListener('click',()=>{const cart=getCart();cart.push(ev);saveCart(cart);updateCartLink();alert('Added to cart');});
}

function renderCreate(){
  const cur = getCurrentUser();
  if(!cur || cur.role!=='organizer'){
    appEl.innerHTML = `<div class="card"><h2>Access denied</h2><p class="muted">Only organizers can create events.</p><div style="margin-top:12px"><button class="btn" onclick="navTo('#dashboard')">Back</button></div></div>`;
    return;
  }
  appEl.innerHTML = `
    <h2>Create Event</h2>
    <form id="create-form">
      <div class="form-row"><input id="title" class="input" placeholder="Title" required></div>
      <div class="form-row row"><input id="date" class="input" type="date"><input id="location" class="input" placeholder="Location"></div>
      <div class="form-row"><textarea id="desc" class="input" rows="4" placeholder="Description"></textarea></div>
      <div class="form-row row"><input id="price" class="input" type="number" placeholder="Price (0 for free)"></div>
      <div><button class="btn">Create</button> <button type="button" class="btn secondary" id="cancel">Cancel</button></div>
    </form>
  `;
  document.getElementById('cancel').addEventListener('click',()=>navTo('#events'));
  document.getElementById('create-form').addEventListener('submit',e=>{
    e.preventDefault();
    const events = loadEvents();
    const id = events.length?Math.max(...events.map(x=>x.id))+1:1;
    const newEv = {id,title:document.getElementById('title').value,date:document.getElementById('date').value||'TBD',location:document.getElementById('location').value,price:Number(document.getElementById('price').value)||0,description:document.getElementById('desc').value};
    events.push(newEv); saveEvents(events); navTo('#events');
  });
}

function renderCart(){
  const cart = getCart();
  if(cart.length===0){appEl.innerHTML='<p>Your cart is empty.</p>';return}
  const total = cart.reduce((s,i)=>s+(i.price||0),0);
  appEl.innerHTML = `
    <h2>Your Cart</h2>
    <div>${cart.map((c,idx)=>`<div class="card"><h3>${c.title}</h3><div class="meta">${c.date} • ${c.location}</div><p>Price: ${c.price?('$'+c.price):'Free'}</p><button data-rem="${idx}" class="btn secondary">Remove</button></div>`).join('')}</div>
    <div style="margin-top:12px"><strong>Total: $${total}</strong></div>
    <div style="margin-top:12px"><button id="checkout" class="btn">Checkout</button></div>
  `;
  appEl.querySelectorAll('[data-rem]').forEach(b=>b.addEventListener('click',e=>{const i=Number(e.currentTarget.getAttribute('data-rem'));cart.splice(i,1);saveCart(cart);renderCart();updateCartLink();}));
  document.getElementById('checkout').addEventListener('click',()=>{saveCart([]);updateCartLink();appEl.innerHTML='<div class="notice">Thank you — your (simulated) purchase is complete.</div>';});
}

function renderAbout(){
  appEl.innerHTML = `
    <h2>About</h2>
    <p>EventApp is a small demo application built with plain HTML, CSS and JavaScript.</p>
    <ul>
      <li><strong>Purpose:</strong> Demonstrate a simple auth, event creation, and a shopping cart.</li>
      <li><strong>Data:</strong> All data (users, events, carts, session) is stored in your browser's <em>localStorage</em> — there is no server backend.</li>
      <li><strong>Accounts:</strong> Sign up as an <em>organizer</em> to create events or as an <em>attendee</em> to browse and add tickets to your cart.</li>
      <li><strong>Limitations:</strong> This is a demo only — passwords are stored in plain text and the app is not production-ready.</li>
    </ul>
    <p class="muted">Tip: Try signing up, create events as an organizer, and add items to the cart to see how it behaves.</p>
  `;
}

function renderUsers(){
  const cur = getCurrentUser();
  if(!cur || cur.role!=='organizer'){
    appEl.innerHTML = `<div class="card"><h2>Access denied</h2><p class="muted">Only organizers can view user data.</p></div>`;
    return;
  }
  appEl.innerHTML = '<h2>Users</h2><div id="users-list">Loading…</div>';
  // Local-only: load users from localStorage and include their carts
  const users = loadUsers().map(u=>({id:u.id,name:u.name,email:u.email,role:u.role, cart: JSON.parse(localStorage.getItem(`ea_cart_user_${u.id}`) || '[]')}));
  renderUsersList(users);

  function renderUsersList(users){
    const el = document.getElementById('users-list');
    if(!users || users.length===0){ el.innerHTML='<p>No users yet.</p>'; return }
    el.innerHTML = users.map(u=>{
      const cartCount = (u.cart && u.cart.length) || 0;
      const thumbnails = (u.cart||[]).slice(0,3).map(it=>`<img src="${it.image||'https://picsum.photos/120/80'}" style="width:60px;height:40px;object-fit:cover;border-radius:6px;margin-right:6px"/>`).join('');
      return `<div class="card"><div class="meta">${u.role} • Cart: ${cartCount}</div><h4>${u.name||u.email}</h4><p class="muted">${u.email}</p><div style="margin-top:8px;display:flex;align-items:center">${thumbnails}</div></div>`
    }).join('');
  }
}

function renderDashboard(){
  const events = loadEvents();
  const total = events.length;
  const free = events.filter(e=>e.price===0).length;
  const paid = total - free;
  const upcoming = events.slice().sort((a,b)=> (a.date||'').localeCompare(b.date||'')).slice(0,5);

  const cur = getCurrentUser();
  // Different dashboards for attendees vs organizers
  if(cur && cur.role === 'attendee'){
    appEl.innerHTML = `
      <div class="dashboard-hero">
        <div style="flex:1">
          <h1>Your Events</h1>
          <p>Browse available events and add them to your cart.</p>
        </div>
        <div class="quick-actions">
          <button class="btn secondary" onclick="navTo('#events')">Browse Events</button>
          <button class="btn" onclick="navTo('#cart')">View Cart (${getCart().length})</button>
        </div>
      </div>
      <div class="card upcoming-list">
        <h3>Available events</h3>
        ${events.length? events.map(ev=>renderEventCard(ev)).join('') : '<p>No events available.</p>'}
      </div>
    `;
    return;
  }

  // Organizer view
  appEl.innerHTML = `
    <div class="dashboard-hero">
      <div style="flex:1">
        <h1>Dashboard</h1>
        <p>Overview of your events and quick actions.</p>
      </div>
      <div class="quick-actions">
        <button class="btn" onclick="navTo('#create')">Create Event</button>
        <button class="btn secondary" onclick="navTo('#events')">View Events</button>
      </div>
    </div>

    <div class="stat-cards">
      <div class="stat-card"><div class="icon">📅</div><div class="label">Total events</div><div class="value">${total}</div></div>
      <div class="stat-card"><div class="icon">🟢</div><div class="label">Free events</div><div class="value">${free}</div></div>
      <div class="stat-card"><div class="icon">💳</div><div class="label">Paid events</div><div class="value">${paid}</div></div>
      <div class="stat-card"><div class="icon">🛒</div><div class="label">Cart items</div><div class="value">${getCart().length}</div></div>
    </div>

    <div class="dashboard-grid">
      <div>
        <div class="card chart">
          <h3>Event breakdown</h3>
          <div style="padding:12px;font-weight:600;color:#324e7b">Paid: ${paid} — Free: ${free}</div>
        </div>

        <div style="margin-top:12px" class="card upcoming-list">
          <h3>Upcoming events</h3>
          ${upcoming.length? upcoming.map(ev=>`<div class="card"><div class="meta">${ev.date} • ${ev.location}</div><h4>${ev.title}</h4></div>`).join('') : '<p>No upcoming events.</p>'}
        </div>
      </div>

      <div>
        <div class="card">
          <h3>Quick stats</h3>
          <p>Total potential revenue: <strong>$${events.reduce((s,e)=>s+(e.price||0),0)}</strong></p>
          <p>Free vs Paid ratio: <strong>${free}:${paid}</strong></p>
        </div>

        <div style="margin-top:12px" class="card">
          <h3>Shortcuts</h3>
          <button class="btn" onclick="navTo('#users')">View Users & Carts</button>
          <button class="btn secondary" onclick="navTo('#cart')">View Cart (${getCart().length})</button>
        </div>
      </div>
    </div>
  `;

  // Chart removed — simple breakdown shown above.
}

function router(){
  const hash = location.hash.replace(/^#/,'')||'home';
  const [route, id] = hash.split('/');
  if(route==='home') renderHome();
  else if(route==='events') renderEvents();
  else if(route==='event' && id) renderEventDetail(id);
  else if(route==='create') renderCreate();
  else if(route==='cart') renderCart();
  else if(route==='dashboard') renderDashboard();
  else if(route==='login') renderLogin();
  else if(route==='signup') renderSignup();
  else if(route==='users') renderUsers();
  else if(route==='about') renderAbout();
  else renderHome();
  updateCartLink();
  updateActiveNav();
}

window.addEventListener('hashchange',router);
window.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('mobile-nav-btn').addEventListener('click',()=>{const nav=document.querySelector('.main-nav');nav.style.display=(nav.style.display==='flex'?'none':'flex')});
  router();
  updateAuthLinks();
});

window.navTo = navTo; // expose for inline handlers
window.loadEvents = loadEvents; window.saveEvents = saveEvents; window.getCart = getCart;