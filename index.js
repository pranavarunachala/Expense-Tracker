const form = document.getElementById("Transaction-form");
const list = document.getElementById("list");
const empty = document.getElementById("empty");
const typeInput = document.getElementById("type");
const toast = document.getElementById("toast");

const ICONS = { Salary: "💼", Food: "🍔", Shopping: "🛍️", Travel: "✈️", Other: "📦" };

let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let filter = "all";
let newestId = null;

const money = (n) => "₹" + n.toLocaleString("en-IN");

function save() {
  localStorage.setItem("transactions", JSON.stringify(transactions));
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove("show"), 1800);
}

const COLORS = {
  Salary: "#12a37f",
  Food: "#f59e0b",
  Shopping: "#ee4f6d",
  Travel: "#3b82f6",
  Other: "#8a5cf6",
};

function renderPie() {
  const pie = document.getElementById("pie");
  const legend = document.getElementById("legend");
  const wrap = document.getElementById("chart-wrap");
  const emptyMsg = document.getElementById("pie-empty");

  // Sum expenses per category
  const byCat = {};
  let total = 0;
  transactions.forEach((t) => {
    if (t.type === "expense") {
      byCat[t.category] = (byCat[t.category] || 0) + t.amount;
      total += t.amount;
    }
  });

  document.getElementById("pie-total").textContent = money(total);
  legend.innerHTML = "";

  if (!total) {
    wrap.style.display = "none";
    emptyMsg.style.display = "block";
    return;
  }
  wrap.style.display = "flex";
  emptyMsg.style.display = "none";

  // Build the conic-gradient slices, biggest category first
  const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  let start = 0;
  const stops = [];

  entries.forEach(([cat, amount]) => {
    const pct = (amount / total) * 100;
    const color = COLORS[cat] || "#999";
    stops.push(`${color} ${start}% ${start + pct}%`);
    start += pct;

    const li = document.createElement("li");
    const swatch = document.createElement("i");
    swatch.className = "swatch";
    swatch.style.background = color;
    const name = document.createElement("span");
    name.textContent = `${ICONS[cat] || "📦"} ${cat}`;
    const pctEl = document.createElement("span");
    pctEl.className = "pct";
    pctEl.textContent = Math.round(pct) + "%";
    name.appendChild(pctEl);
    const val = document.createElement("span");
    val.className = "val";
    val.textContent = money(amount);
    li.append(swatch, name, val);
    legend.appendChild(li);
  });

  pie.style.background = `conic-gradient(${stops.join(", ")})`;
}

function render() {
  renderPie();
  // Totals always cover everything, whatever the filter
  let income = 0, expense = 0;
  transactions.forEach((t) => (t.type === "income" ? (income += t.amount) : (expense += t.amount)));

  document.getElementById("Income").textContent = money(income);
  document.getElementById("Expense").textContent = money(expense);
  document.getElementById("balance").textContent = money(income - expense);

  const total = income + expense;
  document.getElementById("ratio-bar").style.width = total ? (income / total) * 100 + "%" : "0%";

  // List (newest first)
  list.innerHTML = "";
  const visible = transactions
    .filter((t) => filter === "all" || t.type === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  empty.style.display = visible.length ? "none" : "block";

  visible.forEach((t) => {
    const li = document.createElement("li");
    if (t.id === newestId) li.className = "new";

    const icon = document.createElement("div");
    icon.className = "icon";
    icon.textContent = ICONS[t.category] || "📦";

    const meta = document.createElement("div");
    meta.className = "meta";
    const title = document.createElement("p");
    title.className = "title";
    title.textContent = t.description;
    const sub = document.createElement("p");
    sub.className = "sub";
    sub.textContent = `${t.category} • ${new Date(t.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;
    meta.append(title, sub);

    const amt = document.createElement("p");
    const isIn = t.type === "income";
    amt.className = "amt " + (isIn ? "in" : "out");
    amt.textContent = (isIn ? "+" : "−") + money(t.amount);

    const del = document.createElement("button");
    del.className = "del";
    del.setAttribute("aria-label", "Delete transaction");
    del.textContent = "×";
    del.onclick = () => {
      transactions = transactions.filter((x) => x.id !== t.id);
      save();
      render();
      showToast("Transaction deleted");
    };

    li.append(icon, meta, amt, del);
    list.appendChild(li);
  });
  newestId = null;
}

// Income / Expense toggle
document.querySelectorAll(".seg").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".seg").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    typeInput.value = btn.dataset.type;
  });
});

// List filters
document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    filter = chip.dataset.filter;
    render();
  });
});

function setToday() {
  document.getElementById("date").value = new Date().toISOString().slice(0, 10);
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const t = {
    id: Date.now(),
    description: document.getElementById("Description").value.trim(),
    amount: Number(document.getElementById("amount").value),
    type: typeInput.value,
    category: document.getElementById("category").value,
    date: document.getElementById("date").value,
  };
  transactions.push(t);
  newestId = t.id;
  save();
  render();
  showToast(t.type === "income" ? "Income added" : "Expense added");
  form.reset();
  typeInput.value = t.type; // keep the toggle where the user left it
  setToday();
});

// Older saved items have no id, so give them one
transactions = transactions.map((t, i) => (t.id ? t : { ...t, id: Date.now() + i }));
save();

setToday();
render();
