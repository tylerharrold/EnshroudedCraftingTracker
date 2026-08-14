const STORAGE_KEY = "ember-ledger-v1";
const DATABASE = window.EMBER_RECIPE_DATA || { recipeCount: 0, recipes: [] };

const categoryStyle = {
  Alchemy: ["✦", "#75628a"], Bard: ["♫", "#8b6476"], Building: ["▦", "#766449"], Carpentry: ["⌑", "#806044"],
  Crafting: ["◆", "#667060"], Farming: ["❧", "#687b50"], Food: ["◌", "#9a6b45"], "Hollow Halls": ["◈", "#5f6c79"],
  "Hunting & Textiles": ["⌁", "#657469"], Smithing: ["◇", "#5d6871"], Progression: ["♨", "#b45a2f"], Custom: ["✧", "#78695e"]
};

const catalogRecipes = DATABASE.recipes.map((recipe) => {
  const [icon, color] = categoryStyle[recipe.category] || categoryStyle.Crafting;
  return { ...recipe, icon, color };
});

const altarUpgrades = [
  { id: "altar-size-2", name: "Upgrade Altar — Level 2", level: 2, subtitle: "80 × 80 × 80 · Requires Flame 1", output: 1, station: "Flame Altar", stations: ["Flame Altar"], category: "Progression", icon: "II", color: "#60715d", ingredients: { "Shroud Core": 1 } },
  { id: "altar-size-3", name: "Upgrade Altar — Level 3", level: 3, subtitle: "120 × 120 × 120 · Requires Flame 2", output: 1, station: "Flame Altar", stations: ["Flame Altar"], category: "Progression", icon: "III", color: "#60715d", ingredients: { "Shroud Core": 5 } },
  { id: "altar-size-4", name: "Upgrade Altar — Level 4", level: 4, subtitle: "160 × 160 × 160 · Requires Flame 3", output: 1, station: "Flame Altar", stations: ["Flame Altar"], category: "Progression", icon: "IV", color: "#60715d", ingredients: { "Shroud Nexus": 5 } }
];

const flameStrength = [
  { level: 2, subtitle: "+1 attributes · 6 min Shroud · 4 altars", ingredients: { Spark: 1, Resin: 5, "Penny Bun": 5, Bones: 5, "Shroud Liquid": 5, "Animal Fur": 5 } },
  { level: 3, subtitle: "+2 attributes · 7 min Shroud · 6 altars", ingredients: { Spark: 5, Wax: 10, Salt: 10, "Shroud Wood": 10, Flintstone: 10, "Mycelium (Material)": 25, "Scavenger Matron Helmet": 1 } },
  { level: 4, subtitle: "+3 attributes · 8 min Shroud · 7 altars", ingredients: { Spark: 10, Goo: 15, "Corrupted Boar Tusk": 15, "Indigo Plant": 15, Amber: 15, "Copper Ore": 15, "Fell Wispwyvern Head": 1 } },
  { level: 5, subtitle: "+4 attributes · 9 min Shroud · 8 altars", ingredients: { Spark: 20, "Mint Mushroom Meat": 20, "Fossilized Bone": 20, "Ammonia Gland": 20, "Tin Ore": 20, Rooibos: 20, "Fell Monstrosity Head": 1 } },
  { level: 6, subtitle: "+5 attributes · 10 min Shroud · 9 altars", ingredients: { Spark: 40, "Enshrouded Vulture Talon": 40, Saffron: 40, "Iron Ore": 40, Lapislazuli: 40, "Brittle Shroud Flakes": 40, "Fell Sicklescythe Head": 1 } },
  { level: 7, subtitle: "+6 attributes · 11 min Shroud · 10 altars", ingredients: { Spark: 40, Wool: 40, Gentian: 40, Ice: 40, Granite: 40, "Flammable Goo": 40, "Fell Cyclops Head": 1 } },
  { level: 8, subtitle: "+7 attributes · 12 min Shroud · 10 altars", ingredients: { Spark: 50, Obsidian: 50, "Silver Bars": 50, Mauveine: 50, Wolfsbane: 50, Amethyst: 50, "Fell Dragon Youngling Head": 1 } },
  { level: 9, subtitle: "+8 attributes · 13 min Shroud · 10 altars", ingredients: { Spark: 60, "Gold Ore": 60, "Green Vitriol Dust": 60, Passionflower: 30, Aquamarine: 60, Pearl: 30, "Hydrak'Dal Head": 1 } }
].map((tier) => ({ ...tier, id: `flame-strength-${tier.level}`, name: `Strengthen Flame — Level ${tier.level}`, output: 1, station: "Flame Altar", stations: ["Flame Altar"], category: "Progression", icon: String(tier.level), color: "#b45a2f" }));

const fallbackRecipes = [
  { id: "wiki-Glider1", name: "Glider", output: 1, station: "Workbench", stations: ["Workbench"], category: "Crafting", icon: "◇", color: "#47726e", ingredients: { "Shroud Wood": 8, "Animal Fur": 2, String: 2, "Shroud Spores": 2 } },
  { id: "wiki-Grappling Hook1", name: "Grappling Hook", output: 1, station: "Workbench", stations: ["Workbench"], category: "Crafting", icon: "⌁", color: "#5e6872", ingredients: { "Metal Scraps": 4, String: 7, "Shroud Spores": 10 } }
];
if (!catalogRecipes.length) catalogRecipes.push(...fallbackRecipes);

const defaultState = {
  projects: [
    { recipeId: "wiki-Grappling Hook1", quantity: 1 },
    { recipeId: "wiki-Glider1", quantity: 1 },
    { recipeId: "wiki-Small Chest1", quantity: 2 }
  ],
  inventory: { "Shroud Wood": 5, "Animal Fur": 2, String: 6, "Shroud Spores": 7, "Metal Scraps": 4, "Wood Logs": 8, Nails: 3 },
  materialBeforeComplete: {},
  customRecipes: [],
  expandCrafted: true,
  recipeChoices: {}
};

let state = loadState();
let activeFilter = "All";
let activeStation = "All";
let searchTerm = "";
let visibleLimit = 48;
let searchResultIndex = -1;
let toastTimer;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const recipeBook = () => [...catalogRecipes, ...altarUpgrades, ...flameStrength, ...state.customRecipes];
const allRecipes = recipeBook;
const getRecipe = (id) => allRecipes().find((recipe) => recipe.id === id);

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved?.projects || !saved?.inventory) return structuredClone(defaultState);
    const legacyIds = { "grappling-hook": "wiki-Grappling Hook1", glider: "wiki-Glider1", "small-chest": "wiki-Small Chest1", workbench: "wiki-Workbench1", rake: "wiki-Rake1", torch: "wiki-Torch1" };
    saved.projects = saved.projects.map((project) => ({ ...project, recipeId: legacyIds[project.recipeId] || project.recipeId }));
    return { ...structuredClone(defaultState), ...saved, customRecipes: saved.customRecipes || [], recipeChoices: saved.recipeChoices || {}, materialBeforeComplete: saved.materialBeforeComplete || {} };
  } catch { return structuredClone(defaultState); }
}

function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function esc(value) { return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]); }

function directTotals() {
  const needed = {};
  state.projects.forEach((project) => {
    const recipe = getRecipe(project.recipeId);
    if (!recipe) return;
    Object.entries(recipe.ingredients).forEach(([material, amount]) => { needed[material] = (needed[material] || 0) + amount * project.quantity; });
  });
  return needed;
}

function craftableRecipes(material) {
  return recipeBook().filter((recipe) => recipe.category !== "Progression" && recipe.name === material && Object.keys(recipe.ingredients || {}).length);
}

function preferredRecipe(material) {
  const candidates = craftableRecipes(material);
  const selected = state.recipeChoices[material];
  return candidates.find((recipe) => recipe.id === selected) || candidates[0];
}

function calculatePlan() {
  const direct = directTotals();
  if (!state.expandCrafted) return { required: direct, craftSteps: [] };

  const inventoryPool = { ...state.inventory };
  const surplus = {};
  const required = {};
  const steps = new Map();
  const consumers = new Map();

  function resolve(material, requested, trail = new Set(), depth = 0, usedFor = "") {
    if (usedFor) {
      if (!consumers.has(material)) consumers.set(material, new Set());
      consumers.get(material).add(usedFor);
    }
    let amount = requested;
    const surplusUsed = Math.min(surplus[material] || 0, amount);
    surplus[material] = (surplus[material] || 0) - surplusUsed;
    amount -= surplusUsed;
    if (amount <= 0) return;

    const recipe = preferredRecipe(material);
    if (!recipe || trail.has(material)) {
      required[material] = (required[material] || 0) + amount;
      return;
    }

    const ownedUsed = Math.min(inventoryPool[material] || 0, amount);
    inventoryPool[material] = (inventoryPool[material] || 0) - ownedUsed;
    amount -= ownedUsed;
    if (amount <= 0) return;

    const crafts = Math.ceil(amount / (recipe.output || 1));
    surplus[material] = (surplus[material] || 0) + crafts * (recipe.output || 1) - amount;
    const current = steps.get(material) || { material, recipe, crafts: 0, amount: 0, depth, alternatives: craftableRecipes(material) };
    current.crafts += crafts;
    current.amount += amount;
    current.depth = Math.max(current.depth, depth);
    steps.set(material, current);

    const nextTrail = new Set(trail);
    nextTrail.add(material);
    Object.entries(recipe.ingredients).forEach(([ingredient, quantity]) => resolve(ingredient, quantity * crafts, nextTrail, depth + 1, material));
  }

  state.projects.forEach((project) => {
    const recipe = getRecipe(project.recipeId);
    if (!recipe) return;
    Object.entries(recipe.ingredients).forEach(([material, amount]) => resolve(material, amount * project.quantity, new Set(), 0, recipe.name));
  });
  const craftSteps = [...steps.values()].map((step) => ({ ...step, usedFor: [...(consumers.get(step.material) || [])] }));
  return { required, craftSteps: craftSteps.sort((a, b) => b.depth - a.depth || a.material.localeCompare(b.material)) };
}

function totals() { return calculatePlan().required; }

function materialMeta(name) {
  const map = {
    String: ["⌁", "#84745b"], "Wood Logs": ["▰", "#766348"], "Shroud Wood": ["◆", "#48736b"], "Shroud Spores": ["✦", "#806990"],
    "Animal Fur": ["≈", "#947758"], "Metal Scraps": ["◇", "#68727a"], Nails: ["†", "#6c7475"], Stone: ["⬟", "#76756e"],
    Twigs: ["⌇", "#7b694f"], "Plant Fiber": ["❧", "#6f805b"], Spark: ["✧", "#d36c37"], "Shroud Core": ["◈", "#786889"], "Shroud Nexus": ["✦", "#725f8b"]
  };
  return map[name] || [name.slice(0, 1).toUpperCase(), "#6f7a6c"];
}

function render() {
  state.projects = state.projects.filter((project) => getRecipe(project.recipeId));
  const plan = calculatePlan();
  const neededEntries = Object.entries(plan.required).sort((a, b) => {
    const aDone = Math.min(state.inventory[a[0]] || 0, a[1]) / a[1];
    const bDone = Math.min(state.inventory[b[0]] || 0, b[1]) / b[1];
    return aDone - bDone || a[0].localeCompare(b[0]);
  });
  const totalNeeded = neededEntries.reduce((sum, [, amount]) => sum + amount, 0);
  const totalOwned = neededEntries.reduce((sum, [name, amount]) => sum + Math.min(state.inventory[name] || 0, amount), 0);
  const readyTypes = neededEntries.filter(([name, amount]) => (state.inventory[name] || 0) >= amount).length;
  const percent = totalNeeded ? Math.round(totalOwned / totalNeeded * 100) : (state.projects.length ? 100 : 0);

  $("#project-list").innerHTML = state.projects.map((project) => {
    const recipe = getRecipe(project.recipeId);
    const ingredients = Object.entries(recipe.ingredients).map(([name, amount]) => `<span><b>${amount * project.quantity}</b> ${esc(name)}</span>`).join("");
    const outputTag = recipe.output > 1 ? `<span class="station-tag">${recipe.output} per craft</span>` : "";
    return `<article class="project-card"><span class="item-icon" style="--icon-bg:${recipe.color}">${esc(recipe.icon)}</span>
      <div class="project-main"><div class="project-title"><strong>${esc(recipe.name)}</strong><span class="station-tag">${esc(recipe.station)}</span>${outputTag}</div><div class="ingredient-line">${ingredients}</div></div>
      <div class="project-actions"><div class="stepper"><button data-action="decrease" data-id="${esc(recipe.id)}" aria-label="Decrease ${esc(recipe.name)}">−</button><input class="quantity-input" type="number" min="1" max="9999" inputmode="numeric" value="${project.quantity}" data-quantity-id="${esc(recipe.id)}" aria-label="Quantity for ${esc(recipe.name)}" /><button data-action="increase" data-id="${esc(recipe.id)}" aria-label="Increase ${esc(recipe.name)}">+</button></div><button class="icon-button remove-project" data-action="remove" data-id="${esc(recipe.id)}" aria-label="Remove ${esc(recipe.name)}"><svg><use href="#icon-close"></use></svg></button></div></article>`;
  }).join("");
  $("#empty-projects").hidden = state.projects.length > 0;
  $("#project-list").hidden = state.projects.length === 0;

  $("#material-list").innerHTML = neededEntries.length ? neededEntries.map(([name, amount]) => {
    const owned = state.inventory[name] || 0;
    const remaining = Math.max(0, amount - owned);
    const [symbol, color] = materialMeta(name);
    const marker = remaining === 0 ? `<svg><use href="#icon-check"></use></svg>` : esc(symbol);
    return `<div class="material-row ${remaining === 0 ? "complete" : ""}" style="--material-color:${color}"><button class="material-toggle" data-toggle-material="${esc(name)}" aria-pressed="${remaining === 0}" aria-label="${remaining === 0 ? "Uncheck" : "Cross off"} ${esc(name)}"><span class="material-symbol">${marker}</span><span><span class="material-name">${esc(name)}</span><small>${remaining ? `${remaining} still needed` : "Ready to craft — click to undo"}</small></span></button><label class="material-count"><input class="material-owned-input" type="number" min="0" max="999999" inputmode="numeric" value="${owned}" data-material-input="${esc(name)}" aria-label="Owned ${esc(name)}" /><span>/ ${amount}</span></label></div>`;
  }).join("") : `<div class="no-results">${state.projects.length ? "Everything required is already covered by your inventory." : "Add a recipe to build your gathering list."}</div>`;
  $("#expand-crafted").checked = state.expandCrafted;
  $("#craft-steps-wrap").hidden = !state.expandCrafted || !plan.craftSteps.length;
  $("#craft-step-count").textContent = plan.craftSteps.length;
  $("#craft-step-list").innerHTML = plan.craftSteps.map((step) => {
    const produced = step.crafts * (step.recipe.output || 1);
    const choices = step.alternatives.length > 1 ? `<select data-choice-material="${esc(step.material)}" aria-label="Recipe used to make ${esc(step.material)}">${step.alternatives.map((recipe) => `<option value="${esc(recipe.id)}" ${recipe.id === step.recipe.id ? "selected" : ""}>${esc(recipe.station)} · ${Object.entries(recipe.ingredients).map(([name, qty]) => `${qty} ${name}`).join(" + ")}</option>`).join("")}</select>` : "";
    const usedFor = step.usedFor.length ? `<div class="craft-step-use"><span>Used to make</span>${step.usedFor.map((name) => `<b>${esc(name)}</b>`).join("")}</div>` : "";
    return `<article class="craft-step-row"><div class="craft-step-top"><strong>${esc(step.material)}</strong><span>${step.crafts} craft${step.crafts === 1 ? "" : "s"} → ${produced}</span></div><p>${esc(step.recipe.station)} · needs ${step.amount}${step.recipe.output > 1 ? ` · makes ${step.recipe.output} each` : ""}</p>${usedFor}${choices}</article>`;
  }).join("");

  const totalItems = state.projects.reduce((sum, project) => sum + project.quantity * (getRecipe(project.recipeId)?.output || 1), 0);
  $("#plan-count").textContent = state.projects.length;
  $("#stat-items").textContent = totalItems;
  $("#stat-recipes").textContent = `across ${state.projects.length} recipe${state.projects.length === 1 ? "" : "s"}`;
  $("#stat-ready").textContent = readyTypes;
  $("#stat-total-mats").textContent = `of ${neededEntries.length} types covered`;
  $("#stat-missing").textContent = totalNeeded - totalOwned;
  $("#completion-percent").textContent = `${percent}%`;
  $("#completion-ring").style.setProperty("--percent", `${percent * 3.6}deg`);
  $("#gather-progress-label").textContent = `${totalOwned} / ${totalNeeded}`;
  $("#gather-progress-bar").style.width = `${percent}%`;
  renderAltarProgression();
  renderRecipes();
  saveState();
}

function filteredRecipes() {
  return recipeBook().filter((recipe) => {
    const inCategory = activeFilter === "All" || recipe.category === activeFilter;
    const inStation = activeStation === "All" || (recipe.stations || [recipe.station]).includes(activeStation);
    const haystack = `${recipe.name} ${recipe.station} ${recipe.category} ${Object.keys(recipe.ingredients).join(" ")}`.toLowerCase();
    return inCategory && inStation && haystack.includes(searchTerm.toLowerCase());
  });
}

function renderRecipes() {
  const book = recipeBook();
  const categories = ["All", ...new Set(book.map((recipe) => recipe.category))];
  $("#filter-row").innerHTML = categories.map((category) => `<button class="filter-chip ${activeFilter === category ? "active" : ""}" data-filter="${esc(category)}">${esc(category)}</button>`).join("");
  const stations = [...new Set(book.flatMap((recipe) => recipe.stations || [recipe.station]).filter(Boolean))].sort();
  $("#station-select").innerHTML = `<option value="All">All stations</option>${stations.map((station) => `<option value="${esc(station)}" ${activeStation === station ? "selected" : ""}>${esc(station)}</option>`).join("")}`;
  const matches = filteredRecipes();
  const visible = matches.slice(0, visibleLimit);
  $("#result-count").textContent = `${matches.length.toLocaleString()} recipe${matches.length === 1 ? "" : "s"}`;
  $("#database-note").textContent = `${DATABASE.recipeCount.toLocaleString()} recipes + ${altarUpgrades.length + flameStrength.length} altar tiers · Aug 2026`;
  $("#recipe-grid").innerHTML = visible.length ? visible.map((recipe) => {
    const isAdded = state.projects.some((project) => project.recipeId === recipe.id);
    const summary = Object.entries(recipe.ingredients).slice(0, 3).map(([name, qty]) => `${qty} ${name}`).join(" · ");
    const output = recipe.output > 1 ? ` ×${recipe.output}` : "";
    return `<article class="recipe-card"><span class="item-icon" style="--icon-bg:${recipe.color}">${esc(recipe.icon)}</span><h3 title="${esc(recipe.name)}">${esc(recipe.name)}${output}</h3><p title="${esc(summary)}">${esc(recipe.station)} · ${esc(summary)}</p><button class="${isAdded ? "added" : ""}" data-add="${esc(recipe.id)}" aria-label="Add ${esc(recipe.name)}"><svg><use href="#${isAdded ? "icon-check" : "icon-plus"}"></use></svg></button></article>`;
  }).join("") : `<div class="no-results">No recipes match “${esc(searchTerm)}”. Try another search or station.</div>`;
  $("#load-more-btn").parentElement.hidden = visible.length >= matches.length;
}

function topSearchMatches() {
  const term = searchTerm.toLowerCase();
  if (!term) return [];
  return recipeBook().map((recipe) => {
    const name = recipe.name.toLowerCase();
    const ingredients = Object.keys(recipe.ingredients).join(" ").toLowerCase();
    const station = recipe.station.toLowerCase();
    let score = 99;
    if (name.startsWith(term)) score = 0;
    else if (name.includes(term)) score = 1;
    else if (ingredients.includes(term)) score = 2;
    else if (station.includes(term) || recipe.category.toLowerCase().includes(term)) score = 3;
    return { recipe, score };
  }).filter((match) => match.score < 99).sort((a, b) => a.score - b.score || a.recipe.name.localeCompare(b.recipe.name));
}

function renderSearchDropdown() {
  const panel = $("#search-results");
  const input = $("#global-search");
  if (!searchTerm) {
    panel.hidden = true;
    input.setAttribute("aria-expanded", "false");
    searchResultIndex = -1;
    return;
  }
  const allMatches = topSearchMatches();
  const matches = allMatches.slice(0, 8);
  searchResultIndex = Math.min(searchResultIndex, matches.length - 1);
  panel.innerHTML = matches.length ? `${matches.map(({ recipe }, index) => {
    const output = recipe.output > 1 ? ` · makes ${recipe.output}` : "";
    const summary = Object.entries(recipe.ingredients).slice(0, 2).map(([name, qty]) => `${qty} ${name}`).join(" + ");
    return `<button class="search-result ${index === searchResultIndex ? "active" : ""}" id="search-result-${index}" role="option" aria-selected="${index === searchResultIndex}" data-search-add="${esc(recipe.id)}"><span class="item-icon" style="--icon-bg:${recipe.color}">${esc(recipe.icon)}</span><span class="search-result-copy"><strong>${esc(recipe.name)}${recipe.output > 1 ? ` ×${recipe.output}` : ""}</strong><small>${esc(recipe.station)}${output}${summary ? ` · ${esc(summary)}` : ""}</small></span><span class="search-result-action">+</span></button>`;
  }).join("")}<div class="search-footer"><span>${allMatches.length.toLocaleString()} match${allMatches.length === 1 ? "" : "es"}</span><span>↑↓ choose · Enter add</span></div>` : `<div class="search-empty">No recipes or ingredients match “${esc(searchTerm)}”.</div>`;
  panel.hidden = false;
  input.setAttribute("aria-expanded", "true");
  if (searchResultIndex >= 0) input.setAttribute("aria-activedescendant", `search-result-${searchResultIndex}`); else input.removeAttribute("aria-activedescendant");
}

function closeSearchDropdown() {
  $("#search-results").hidden = true;
  $("#global-search").setAttribute("aria-expanded", "false");
  $("#global-search").removeAttribute("aria-activedescendant");
  searchResultIndex = -1;
}

function addSearchResult(index = 0) {
  const match = topSearchMatches()[index];
  if (!match) return;
  addProject(match.recipe.id);
  $("#global-search").value = "";
  searchTerm = "";
  visibleLimit = 48;
  renderRecipes();
  closeSearchDropdown();
}

function tierMarkup(recipe) {
  const isAdded = state.projects.some((project) => project.recipeId === recipe.id);
  const materials = Object.entries(recipe.ingredients).map(([name, qty]) => `<span><b>${qty}</b> ${esc(name)}</span>`).join(" · ");
  return `<article class="tier-row"><span class="tier-badge">${recipe.level}</span><div class="tier-copy"><div class="tier-title"><strong>Level ${recipe.level}</strong><span>${esc(recipe.subtitle)}</span></div><div class="tier-materials">${materials}</div></div><button class="tier-add ${isAdded ? "added" : ""}" data-add="${recipe.id}" aria-label="Add ${esc(recipe.name)}"><svg><use href="#${isAdded ? "icon-check" : "icon-plus"}"></use></svg></button></article>`;
}

function renderAltarProgression() {
  $("#altar-upgrade-list").innerHTML = `<article class="tier-row"><span class="tier-badge">1</span><div class="tier-copy"><div class="tier-title"><strong>Level 1</strong><span>40 × 40 × 40 · Starting size</span></div><div class="tier-materials">No upgrade materials required</div></div></article>${altarUpgrades.map(tierMarkup).join("")}`;
  $("#flame-strength-list").innerHTML = flameStrength.map(tierMarkup).join("");
}

function addProject(id) {
  const recipe = getRecipe(id);
  if (!recipe) return;
  const current = state.projects.find((project) => project.recipeId === id);
  if (current) current.quantity += 1; else state.projects.push({ recipeId: id, quantity: 1 });
  showToast(`${recipe.name} added to your plan`);
  render();
}

function updateProject(id, action, value) {
  const project = state.projects.find((entry) => entry.recipeId === id);
  if (!project) return;
  if (action === "increase") project.quantity += 1;
  if (action === "decrease") project.quantity = Math.max(1, project.quantity - 1);
  if (action === "set") project.quantity = Math.min(9999, Math.max(1, Number.parseInt(value, 10) || 1));
  if (action === "remove") state.projects = state.projects.filter((entry) => entry.recipeId !== id);
  render();
}

function setMaterialAmount(name, value) {
  const amount = Math.min(999999, Math.max(0, Number.parseInt(value, 10) || 0));
  state.inventory[name] = amount;
  delete state.materialBeforeComplete[name];
  render();
}

function toggleMaterial(name) {
  const required = totals()[name] || 0;
  const owned = state.inventory[name] || 0;
  if (owned >= required) {
    state.inventory[name] = state.materialBeforeComplete[name] ?? 0;
    delete state.materialBeforeComplete[name];
    showToast(`${name} unchecked`);
  } else {
    state.materialBeforeComplete[name] = owned;
    state.inventory[name] = required;
    showToast(`${name} crossed off`);
  }
  render();
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

$("#project-list").addEventListener("click", (event) => { const button = event.target.closest("button[data-action]"); if (button) updateProject(button.dataset.id, button.dataset.action); });
$("#project-list").addEventListener("change", (event) => { const input = event.target.closest("input[data-quantity-id]"); if (input) updateProject(input.dataset.quantityId, "set", input.value); });
$("#project-list").addEventListener("focusout", (event) => { const input = event.target.closest("input[data-quantity-id]"); if (input) updateProject(input.dataset.quantityId, "set", input.value); });
$("#project-list").addEventListener("keydown", (event) => { const input = event.target.closest("input[data-quantity-id]"); if (input && event.key === "Enter") { event.preventDefault(); updateProject(input.dataset.quantityId, "set", input.value); } });
$("#material-list").addEventListener("click", (event) => { const button = event.target.closest("button[data-toggle-material]"); if (button) toggleMaterial(button.dataset.toggleMaterial); });
$("#material-list").addEventListener("change", (event) => { const input = event.target.closest("input[data-material-input]"); if (input) setMaterialAmount(input.dataset.materialInput, input.value); });
$("#material-list").addEventListener("keydown", (event) => { const input = event.target.closest("input[data-material-input]"); if (input && event.key === "Enter") { event.preventDefault(); setMaterialAmount(input.dataset.materialInput, input.value); } });
$("#expand-crafted").addEventListener("change", (event) => { state.expandCrafted = event.target.checked; render(); showToast(state.expandCrafted ? "Crafted materials expanded" : "Showing direct ingredients"); });
$("#craft-step-list").addEventListener("change", (event) => {
  const select = event.target.closest("select[data-choice-material]");
  if (!select) return;
  state.recipeChoices[select.dataset.choiceMaterial] = select.value;
  render();
  showToast(`${select.dataset.choiceMaterial} recipe updated`);
});
[$("#recipe-grid"), $("#altar-upgrade-list"), $("#flame-strength-list")].forEach((container) => container.addEventListener("click", (event) => { const button = event.target.closest("button[data-add]"); if (button) addProject(button.dataset.add); }));
$("#filter-row").addEventListener("click", (event) => { const button = event.target.closest("[data-filter]"); if (!button) return; activeFilter = button.dataset.filter; visibleLimit = 48; renderRecipes(); });
$("#station-select").addEventListener("change", (event) => { activeStation = event.target.value; visibleLimit = 48; renderRecipes(); });
$("#load-more-btn").addEventListener("click", () => { visibleLimit += 48; renderRecipes(); });
$("#global-search").addEventListener("input", (event) => { searchTerm = event.target.value.trim(); searchResultIndex = -1; visibleLimit = 48; renderRecipes(); renderSearchDropdown(); });
$("#global-search").addEventListener("focus", () => renderSearchDropdown());
$("#global-search").addEventListener("keydown", (event) => {
  const matches = topSearchMatches().slice(0, 8);
  if (event.key === "ArrowDown" && matches.length) { event.preventDefault(); searchResultIndex = (searchResultIndex + 1) % matches.length; renderSearchDropdown(); }
  if (event.key === "ArrowUp" && matches.length) { event.preventDefault(); searchResultIndex = searchResultIndex <= 0 ? matches.length - 1 : searchResultIndex - 1; renderSearchDropdown(); }
  if (event.key === "Enter" && matches.length) { event.preventDefault(); addSearchResult(searchResultIndex < 0 ? 0 : searchResultIndex); }
  if (event.key === "Escape") { event.preventDefault(); closeSearchDropdown(); }
});
$("#search-results").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-search-add]");
  if (!button) return;
  addProject(button.dataset.searchAdd);
  $("#global-search").value = "";
  searchTerm = "";
  visibleLimit = 48;
  renderRecipes();
  closeSearchDropdown();
});
document.addEventListener("pointerdown", (event) => { if (!event.target.closest(".search-wrap")) closeSearchDropdown(); });
document.addEventListener("keydown", (event) => { if (event.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) { event.preventDefault(); $("#global-search").focus(); } });

function scrollToSection(selector) { $(selector).scrollIntoView({ behavior: "smooth", block: "start" }); $(".sidebar").classList.remove("open"); }
$("#browse-btn").addEventListener("click", () => scrollToSection("#recipe-section"));
$("#empty-projects button").addEventListener("click", () => scrollToSection("#recipe-section"));
$$(`.nav-item`).forEach((button) => button.addEventListener("click", () => {
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item === button));
  const targets = { materials: "#materials-panel", altar: "#flame-section", recipes: "#recipe-section", plans: ".hero" };
  scrollToSection(targets[button.dataset.view]);
}));
$(".mobile-menu").addEventListener("click", () => $(".sidebar").classList.toggle("open"));

$("#new-recipe-btn").addEventListener("click", () => $("#recipe-dialog").showModal());
$("#recipe-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const ingredients = {};
  const lines = String(data.get("ingredients")).split("\n").map((line) => line.trim()).filter(Boolean);
  for (const line of lines) {
    const match = line.match(/^(.+?)[,:]\s*(\d+)$/);
    if (!match || Number(match[2]) < 1) { $("#form-error").textContent = `Couldn’t read “${line}”. Use: Material, quantity`; return; }
    ingredients[match[1].trim()] = Number(match[2]);
  }
  if (!lines.length) { $("#form-error").textContent = "Add at least one ingredient."; return; }
  const name = String(data.get("name")).trim();
  const id = `custom-${Date.now()}`;
  state.customRecipes.push({ id, name, output: 1, station: String(data.get("station")).trim(), stations: [String(data.get("station")).trim()], category: String(data.get("category")), ...Object.fromEntries([["icon", categoryStyle.Custom[0]], ["color", categoryStyle.Custom[1]]]), ingredients });
  event.currentTarget.reset();
  $("#form-error").textContent = "";
  $("#recipe-dialog").close();
  addProject(id);
});

$("#clear-inventory-btn").addEventListener("click", () => { if (!confirm("Clear every owned material amount? Your crafting plans will stay.")) return; state.inventory = {}; render(); showToast("Inventory cleared"); });
$("#reset-btn").addEventListener("click", () => { if (!confirm("Reset Ember Ledger to its starter data? This cannot be undone.")) return; state = structuredClone(defaultState); render(); showToast("Starter data restored"); });
$("#export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `ember-ledger-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("Backup exported");
});

render();
