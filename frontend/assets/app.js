
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const API = {
  async list() {
    const r = await fetch(`${window.API_BASE}/players`);
    return r.json();
  },
  async create(payload) {
    const r = await fetch(`${window.API_BASE}/players`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!r.ok) throw new Error((await r.json()).error || "Failed");
    return r.json();
  },
  async patch(id, payload) {
    const r = await fetch(`${window.API_BASE}/players/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!r.ok) throw new Error((await r.json()).error || "Failed");
    return r.json();
  },
  async setStats(id, payload) {
    const r = await fetch(`${window.API_BASE}/players/${id}/stats`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!r.ok) throw new Error((await r.json()).error || "Failed");
    return r.json();
  },
  async remove(id) {
    const r = await fetch(`${window.API_BASE}/players/${id}`, { method: "DELETE" });
    if (!r.ok) throw new Error((await r.json()).error || "Failed");
    return r.json();
  }
};

let STATE = {
  players: [],
  search: "",
  sortBy: "name",
};

function toast(msg, duration = 2000){
  const el = $("#toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), duration);
}

function openModal(mode="add", player=null){
  $("#modal").classList.remove("hidden");
  $("#modalTitle").textContent = mode === "add" ? "Add Player" : "Edit Player";
  $("#deleteBtn").classList.toggle("hidden", mode === "add");
  $("#playerId").value = player?.id || "";
  $("#nameInput").value = player?.name || "";
  $("#teamInput").value = player?.team || "";
  $("#positionInput").value = player?.position || "";
  $("#gamesInput").value = player?.stats?.games ?? 0;
  $("#pointsInput").value = player?.stats?.points ?? 0;
  $("#assistsInput").value = player?.stats?.assists ?? 0;
  $("#reboundsInput").value = player?.stats?.rebounds ?? 0;
  $("#winsInput").value = player?.stats?.wins ?? 0;
  $("#lossesInput").value = player?.stats?.losses ?? 0;
}

function closeModal(){ $("#modal").classList.add("hidden"); }

function statAvg(p, key){
  const g = Number(p.stats?.games || 0) || 1;
  return (Number(p.stats?.[key] || 0) / g).toFixed(1);
}

function render(){
  const tbody = $("#playersTbody");
  const search = STATE.search.toLowerCase();
  const sorted = [...STATE.players].sort((a,b)=>{
    const k = STATE.sortBy;
    if(["points","assists","rebounds"].includes(k)){
      return (b.stats?.[k]||0) - (a.stats?.[k]||0);
    }
    return String(a[k]||"").localeCompare(String(b[k]||""));
  });
  const filtered = sorted.filter(p => 
    [p.name, p.team, p.position].some(v => String(v||"").toLowerCase().includes(search))
  );
  $("#countBadge").textContent = `${filtered.length} ${filtered.length===1?"player":"players"}`;

  tbody.innerHTML = filtered.map(p => `
    <tr>
      <td><strong>${p.name}</strong></td>
      <td><span class="tag">${p.team||"-"}</span></td>
      <td>${p.position||"-"}</td>
      <td>${p.stats?.games ?? 0}</td>
      <td title="Avg: ${statAvg(p,"points")}">${p.stats?.points ?? 0}</td>
      <td title="Avg: ${statAvg(p,"assists")}">${p.stats?.assists ?? 0}</td>
      <td title="Avg: ${statAvg(p,"rebounds")}">${p.stats?.rebounds ?? 0}</td>
      <td>${p.stats?.wins ?? 0}-${p.stats?.losses ?? 0}</td>
      <td class="actions-cell">
        <button class="icon-btn" data-action="edit" data-id="${p.id}" title="Edit">✎</button>
        <button class="icon-btn" data-action="quick-stats" data-id="${p.id}" title="Quick add stats">➕</button>
        <button class="icon-btn" data-action="delete" data-id="${p.id}" title="Delete">🗑️</button>
      </td>
    </tr>
  `).join("");
}

async function refresh(){
  STATE.players = await API.list();
  render();
}

function getFormPayload(){
  return {
    name: $("#nameInput").value.trim(),
    team: $("#teamInput").value.trim(),
    position: $("#positionInput").value.trim(),
    stats: {
      games: Number($("#gamesInput").value || 0),
      points: Number($("#pointsInput").value || 0),
      assists: Number($("#assistsInput").value || 0),
      rebounds: Number($("#reboundsInput").value || 0),
      wins: Number($("#winsInput").value || 0),
      losses: Number($("#lossesInput").value || 0),
    }
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  // Controls
  $("#addPlayerBtn").addEventListener("click", ()=> openModal("add"));
  $("#closeModal").addEventListener("click", closeModal);
  $("#searchInput").addEventListener("input", (e)=>{ STATE.search = e.target.value; render(); });
  $("#sortSelect").addEventListener("change", (e)=>{ STATE.sortBy = e.target.value; render(); });

  // table actions
  $("#playersTbody").addEventListener("click", async (e)=>{
    const btn = e.target.closest("button[data-action]");
    if(!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    const player = STATE.players.find(p=>p.id===id);
    if(action === "edit"){
      openModal("edit", player);
    } else if (action === "delete"){
      if(confirm(`Delete ${player.name}?`)){
        try { await API.remove(id); toast("Deleted"); refresh(); } catch(e){ toast(e.message); }
      }
    } else if (action === "quick-stats"){
      // increase games by 1 for a quick stat add (demo)
      const s = player.stats||{};
      const payload = {
        games: Number(s.games||0)+1,
        points: Number(s.points||0),
        assists: Number(s.assists||0),
        rebounds: Number(s.rebounds||0),
        wins: Number(s.wins||0),
        losses: Number(s.losses||0),
      };
      try { await API.setStats(player.id, payload); toast("Stats updated"); refresh(); } catch(e){ toast(e.message); }
    }
  });

  // form submit
  $("#playerForm").addEventListener("submit", async (e)=>{
    e.preventDefault();
    const id = $("#playerId").value;
    const payload = getFormPayload();
    try{
      if(id){
        await API.patch(id, payload);
        await API.setStats(id, payload.stats);
        toast("Updated");
      }else{
        const created = await API.create(payload);
        if(payload.stats) await API.setStats(created.id, payload.stats);
        toast("Created");
      }
      closeModal();
      refresh();
    }catch(err){
      toast(err.message || "Failed");
    }
  });

  // delete from modal
  $("#deleteBtn").addEventListener("click", async ()=>{
    const id = $("#playerId").value;
    if(!id) return;
    if(confirm("Delete this player?")){
      try { await API.remove(id); toast("Deleted"); closeModal(); refresh(); } catch(e){ toast(e.message); }
    }
  });

  // initial load
  try {
    await refresh();
  } catch (e) {
    toast("Backend not reachable. Start the backend on port 4000.");
  }
});
