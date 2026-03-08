import { useState, useEffect, useRef } from “react”;

const TABS = [“Dashboard”, “Clients”, “Invoices”, “Time Tracker”, “Add Invoice”, “Reminders”];

const STATUS_COLORS = {
Paid: { bg: “rgba(16,185,129,0.08)”, text: “#6ee7b7”, dot: “#10b981”, border: “rgba(16,185,129,0.2)” },
Pending: { bg: “rgba(245,158,11,0.08)”, text: “#fcd34d”, dot: “#f59e0b”, border: “rgba(245,158,11,0.2)” },
Overdue: { bg: “rgba(239,68,68,0.08)”, text: “#fca5a5”, dot: “#ef4444”, border: “rgba(239,68,68,0.2)” },
};

const initialClients = [
{ id: 1, name: “Acme Corp”, email: “billing@acme.com”, rate: 85 },
{ id: 2, name: “Nova Studio”, email: “pay@novastudio.io”, rate: 120 },
];

const initialInvoices = [
{ id: “INV-001”, clientId: 1, description: “Website Redesign”, hours: 12, amount: 1020, status: “Paid”, date: “2026-02-10”, due: “2026-02-24” },
{ id: “INV-002”, clientId: 2, description: “Brand Identity Package”, hours: 8, amount: 960, status: “Pending”, date: “2026-02-20”, due: “2026-03-06” },
{ id: “INV-003”, clientId: 1, description: “SEO Audit”, hours: 5, amount: 425, status: “Overdue”, date: “2026-01-15”, due: “2026-01-29” },
];

function fmt(n) { return “$” + Number(n).toLocaleString(“en-US”, { minimumFractionDigits: 2 }); }
function fmtTime(s) {
const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
}

const FInput = ({ label, …props }) => (

<div style={{ marginBottom: 16 }}>
{label && <label style={{ fontSize: 10, color: "#555", letterSpacing: 2, display: "block", marginBottom: 7, textTransform: "uppercase", fontWeight: 600 }}>{label}</label>}
<input {...props} style={{ width: "100%", background: "#0c0c0c", border: "1px solid #252525", borderRadius: 9, padding: "11px 14px", color: "#f0ece4", fontSize: 14, fontFamily: "'DM Sans', sans-serif", outline: "none", transition: "border 0.2s", ...(props.style||{}) }} />
</div>
);

const FSelect = ({ label, children, …props }) => (

<div style={{ marginBottom: 16 }}>
{label && <label style={{ fontSize: 10, color: "#555", letterSpacing: 2, display: "block", marginBottom: 7, textTransform: "uppercase", fontWeight: 600 }}>{label}</label>}
<select {...props} style={{ width: "100%", background: "#0c0c0c", border: "1px solid #252525", borderRadius: 9, padding: "11px 14px", color: props.value ? "#f0ece4" : "#555", fontSize: 14, fontFamily: "'DM Sans', sans-serif", outline: "none" }}>
{children}
</select>
</div>
);

const Btn = ({ children, variant = “gold”, style = {}, …props }) => {
const variants = {
gold: { background: “#c9a96e”, color: “#0a0a0a” },
ghost: { background: “#1c1c1c”, color: “#888”, border: “1px solid #252525” },
danger: { background: “rgba(239,68,68,0.1)”, color: “#fca5a5”, border: “1px solid rgba(239,68,68,0.25)” },
green: { background: “rgba(16,185,129,0.1)”, color: “#6ee7b7”, border: “1px solid rgba(16,185,129,0.25)” },
};
return (
<button {…props} style={{ border: “none”, borderRadius: 9, padding: “10px 18px”, fontWeight: 600, cursor: “pointer”, fontSize: 13, fontFamily: “‘DM Sans’, sans-serif”, transition: “all 0.18s”, …variants[variant], …style }}>
{children}
</button>
);
};

export default function App() {
const [tab, setTab] = useState(“Dashboard”);
const [clients, setClients] = useState(initialClients);
const [invoices, setInvoices] = useState(initialInvoices);
const [form, setForm] = useState({ clientId: “”, description: “”, hours: “”, due: “” });
const [newClient, setNewClient] = useState({ name: “”, email: “”, rate: “” });
const [toast, setToast] = useState(null);

// Time tracker state
const [timerRunning, setTimerRunning] = useState(false);
const [timerSeconds, setTimerSeconds] = useState(0);
const [timerClient, setTimerClient] = useState(””);
const [timerDesc, setTimerDesc] = useState(””);
const [timeLogs, setTimeLogs] = useState([
{ id: 1, clientId: 1, description: “Initial consultation”, seconds: 3600, date: “2026-03-01” },
{ id: 2, clientId: 2, description: “Wireframe review”, seconds: 5400, date: “2026-03-04” },
]);
const intervalRef = useRef(null);

// Reminders state
const [reminders, setReminders] = useState([
{ id: 1, invoiceId: “INV-002”, message: “Follow up with Nova Studio — invoice due Mar 6”, dueDate: “2026-03-05”, sent: false },
{ id: 2, invoiceId: “INV-003”, message: “Overdue reminder: Acme Corp SEO Audit”, dueDate: “2026-02-01”, sent: true },
]);
const [newReminder, setNewReminder] = useState({ invoiceId: “”, message: “”, dueDate: “” });

useEffect(() => {
if (timerRunning) {
intervalRef.current = setInterval(() => setTimerSeconds(s => s + 1), 1000);
} else {
clearInterval(intervalRef.current);
}
return () => clearInterval(intervalRef.current);
}, [timerRunning]);

const showToast = (msg, type = “info”) => {
setToast({ msg, type });
setTimeout(() => setToast(null), 3000);
};

const totalEarned = invoices.filter(i => i.status === “Paid”).reduce((s, i) => s + i.amount, 0);
const totalPending = invoices.filter(i => i.status === “Pending”).reduce((s, i) => s + i.amount, 0);
const totalOverdue = invoices.filter(i => i.status === “Overdue”).reduce((s, i) => s + i.amount, 0);
const totalTrackedHours = timeLogs.reduce((s, l) => s + l.seconds, 0) / 3600;

const clientName = (id) => clients.find(c => c.id === (typeof id === “string” ? parseInt(id) : id))?.name || “Unknown”;

const addInvoice = () => {
const client = clients.find(c => c.id === parseInt(form.clientId));
if (!client || !form.description || !form.hours || !form.due) return showToast(“Please fill all fields.”);
const amount = parseFloat((parseFloat(form.hours) * client.rate).toFixed(2));
const id = “INV-” + String(invoices.length + 1).padStart(3, “0”);
setInvoices([…invoices, { id, clientId: client.id, description: form.description, hours: parseFloat(form.hours), amount, status: “Pending”, date: new Date().toISOString().split(“T”)[0], due: form.due }]);
setForm({ clientId: “”, description: “”, hours: “”, due: “” });
showToast(id + “ created!”, “success”);
setTab(“Invoices”);
};

const addClient = () => {
if (!newClient.name || !newClient.email || !newClient.rate) return showToast(“Fill all client fields.”);
setClients([…clients, { id: Date.now(), …newClient, rate: parseFloat(newClient.rate) }]);
setNewClient({ name: “”, email: “”, rate: “” });
showToast(“Client added!”, “success”);
};

const stopAndLog = () => {
if (!timerClient || timerSeconds < 1) return showToast(“Select a client first.”);
setTimeLogs(prev => […prev, { id: Date.now(), clientId: parseInt(timerClient), description: timerDesc || “Untitled session”, seconds: timerSeconds, date: new Date().toISOString().split(“T”)[0] }]);
setTimerRunning(false); setTimerSeconds(0); setTimerDesc(””); setTimerClient(””);
showToast(“Session logged!”, “success”);
};

const addReminder = () => {
if (!newReminder.invoiceId || !newReminder.message || !newReminder.dueDate) return showToast(“Fill all reminder fields.”);
setReminders([…reminders, { id: Date.now(), …newReminder, sent: false }]);
setNewReminder({ invoiceId: “”, message: “”, dueDate: “” });
showToast(“Reminder scheduled!”, “success”);
};

const sendEmailReminder = (reminder) => {
const inv = invoices.find(i => i.id === reminder.invoiceId);
const client = clients.find(c => c.id === inv?.clientId);
const body = `Hi ${client?.name || ""},\n\n${reminder.message}\n\nInvoice: ${reminder.invoiceId}\nAmount Due: ${fmt(inv?.amount || 0)}\nDue Date: ${inv?.due || ""}\n\nPlease let me know if you have any questions.\n\nThank you!`;
window.open(`mailto:${client?.email || ""}?subject=Invoice Reminder: ${reminder.invoiceId}&body=${encodeURIComponent(body)}`);
setReminders(reminders.map(r => r.id === reminder.id ? { …r, sent: true } : r));
showToast(“Email client opened!”, “success”);
};

const exportInvoicePDF = (inv) => {
const client = clients.find(c => c.id === inv.clientId);
const w = window.open(””, “_blank”);
w.document.write(`<!DOCTYPE html><html><head><title>${inv.id}</title> <style> @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=DM+Sans:wght@300;400;500;600&display=swap'); *{margin:0;padding:0;box-sizing:border-box} body{font-family:'DM Sans',sans-serif;background:#fff;color:#111;padding:64px;max-width:800px;margin:0 auto} .logo{font-family:'Playfair Display',serif;font-size:22px;color:#111;margin-bottom:48px} .logo span{color:#c9a96e} .top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:48px;padding-bottom:32px;border-bottom:2px solid #f5f0ea} .inv-num{font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#bbb;margin-bottom:4px} .inv-title{font-family:'Playfair Display',serif;font-size:40px} .grid{display:grid;grid-template-columns:1fr 1fr;gap:48px;margin-bottom:48px} .block label{font-size:9px;text-transform:uppercase;letter-spacing:2px;color:#bbb;display:block;margin-bottom:6px} .block p{font-size:15px;font-weight:500} .block p.sub{font-size:13px;color:#888;margin-top:3px;font-weight:400} table{width:100%;border-collapse:collapse;margin-bottom:0} thead th{font-size:9px;text-transform:uppercase;letter-spacing:2px;color:#bbb;padding:10px 0;border-bottom:1px solid #f0ece4;text-align:left;font-weight:600} tbody td{padding:20px 0;border-bottom:1px solid #f7f5f2;font-size:14px} .tr{display:flex;justify-content:flex-end;margin-top:32px} .total{background:#0f0f0f;color:#fff;padding:22px 36px;border-radius:14px;text-align:right} .total .tl{font-size:10px;color:#666;text-transform:uppercase;letter-spacing:2px;margin-bottom:8px} .total .ta{font-family:'Playfair Display',serif;font-size:36px;color:#c9a96e} .badge{display:inline-block;padding:4px 14px;border-radius:20px;font-size:11px;font-weight:600;background:${inv.status==="Paid"?"#dcfce7":inv.status==="Pending"?"#fef9c3":"#fee2e2"};color:${inv.status==="Paid"?"#166534":inv.status==="Pending"?"#854d0e":"#991b1b"}} .footer{margin-top:64px;padding-top:24px;border-top:1px solid #f0ece4;font-size:11px;color:#ccc;display:flex;justify-content:space-between} </style></head><body> <div class="logo">Freelance<span>OS</span></div> <div class="top"> <div class="grid" style="margin-bottom:0;gap:64px"> <div class="block"><label>Bill To</label><p>${client?.name||"—"}</p><p class="sub">${client?.email||""}</p></div> <div><div style="display:grid;grid-template-columns:1fr 1fr;gap:24px"> <div class="block"><label>Issued</label><p style="font-size:14px">${inv.date}</p></div> <div class="block"><label>Due</label><p style="font-size:14px">${inv.due}</p></div> <div class="block"><label>Status</label><p><span class="badge">${inv.status}</span></p></div> <div class="block"><label>Rate</label><p style="font-size:14px">${fmt(client?.rate||0)}/hr</p></div> </div></div> </div> <div style="text-align:right"><div class="inv-num">${inv.id}</div><div class="inv-title">Invoice</div></div> </div> <table><thead><tr><th>Description</th><th>Hours</th><th>Rate</th><th style="text-align:right">Total</th></tr></thead> <tbody><tr><td style="font-weight:500">${inv.description}</td><td>${inv.hours}h</td><td>${fmt(client?.rate||0)}/hr</td><td style="text-align:right;font-weight:700;font-size:16px">${fmt(inv.amount)}</td></tr></tbody></table> <div class="tr"><div class="total"><div class="tl">Amount Due</div><div class="ta">${fmt(inv.amount)}</div></div></div> <div class="footer"><span>FreelanceOS · Professional Invoice</span><span>Generated ${new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})}</span></div> <script>window.onload=()=>{setTimeout(()=>window.print(),400)}<\/script> </body></html>`);
w.document.close();
showToast(“PDF ready to save!”, “success”);
};

const card = { background: “#111”, border: “1px solid #1c1c1c”, borderRadius: 14, padding: 24 };

return (
<div style={{ fontFamily: “‘DM Sans’, sans-serif”, background: “#0a0a0a”, minHeight: “100vh”, color: “#f0ece4” }}>
<style>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Sans:wght@300;400;500;600&display=swap'); *{box-sizing:border-box;margin:0;padding:0} input:focus,select:focus{border-color:#c9a96e !important;box-shadow:0 0 0 3px rgba(201,169,110,0.1) !important} .rh:hover{background:rgba(255,255,255,0.02) !important} .bh:hover{opacity:0.8;transform:translateY(-1px)} .tb:hover{color:#c9a96e !important} ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:#0a0a0a}::-webkit-scrollbar-thumb{background:#222;border-radius:3px} @keyframes su{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}} @keyframes blink{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>

```
<div style={{ maxWidth: 1040, margin: "0 auto", padding: "0 24px 80px" }}>

{/* Header */}
<div style={{ padding: "38px 0 26px", borderBottom: "1px solid #181818", marginBottom: 28, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
<div>
<div style={{ fontSize: 9, letterSpacing: 5, color: "#c9a96e", textTransform: "uppercase", marginBottom: 8, fontWeight: 600 }}>Freelance OS</div>
<h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: 32, fontWeight: 700, lineHeight: 1 }}>Invoice Tracker</h1>
</div>
<div style={{ display: "flex", gap: 28 }}>
{[
{ label: "Total Earned", value: fmt(totalEarned), color: "#6ee7b7" },
{ label: "Pending", value: fmt(totalPending), color: "#fcd34d" },
{ label: "Hours Tracked", value: totalTrackedHours.toFixed(1) + "h", color: "#c9a96e" },
].map(s => (
<div key={s.label} style={{ textAlign: "right" }}>
<div style={{ fontSize: 9, color: "#3a3a3a", textTransform: "uppercase", letterSpacing: 2, marginBottom: 5, fontWeight: 600 }}>{s.label}</div>
<div style={{ fontFamily: "'Playfair Display',serif", fontSize: 20, color: s.color }}>{s.value}</div>
</div>
))}
</div>
</div>

{/* Nav */}
<div style={{ display: "flex", gap: 2, marginBottom: 30, background: "#0f0f0f", padding: 4, borderRadius: 12, width: "fit-content", border: "1px solid #1c1c1c" }}>
{TABS.map(t => (
<button key={t} className="tb" onClick={() => setTab(t)} style={{ padding: "8px 15px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, fontWeight: tab === t ? 600 : 400, background: tab === t ? "#c9a96e" : "transparent", color: tab === t ? "#0a0a0a" : "#444", fontFamily: "'DM Sans',sans-serif", transition: "all 0.15s", whiteSpace: "nowrap" }}>{t}</button>
))}
</div>

{/* ── DASHBOARD ── */}
{tab === "Dashboard" && (
<div>
<div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 24 }}>
{[
{ label: "Total Paid", value: totalEarned, color: "#10b981", bg: "rgba(16,185,129,0.05)", border: "rgba(16,185,129,0.12)" },
{ label: "Awaiting Payment", value: totalPending, color: "#f59e0b", bg: "rgba(245,158,11,0.05)", border: "rgba(245,158,11,0.12)" },
{ label: "Overdue", value: totalOverdue, color: "#ef4444", bg: "rgba(239,68,68,0.05)", border: "rgba(239,68,68,0.12)" },
].map(s => (
<div key={s.label} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 14, padding: "22px 20px" }}>
<div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: 3, color: s.color, marginBottom: 10, fontWeight: 600 }}>{s.label}</div>
<div style={{ fontFamily: "'Playfair Display',serif", fontSize: 28, color: "#f0ece4" }}>{fmt(s.value)}</div>
</div>
))}
</div>
<div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 14 }}>
<div style={card}>
<div style={{ fontSize: 9, letterSpacing: 3, color: "#333", textTransform: "uppercase", marginBottom: 18, fontWeight: 600 }}>Recent Invoices</div>
{invoices.slice(-4).reverse().map((inv, i) => {
const sc = STATUS_COLORS[inv.status];
return (
<div key={inv.id} className="rh" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: i < 3 ? "1px solid #181818" : "none" }}>
<div style={{ display: "flex", gap: 12, alignItems: "center" }}>
<div style={{ width: 34, height: 34, borderRadius: 8, background: "#181818", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#c9a96e", fontWeight: 700 }}>{inv.id.split("-")[1]}</div>
<div><div style={{ fontSize: 13, fontWeight: 500 }}>{inv.description}</div><div style={{ fontSize: 11, color: "#333", marginTop: 2 }}>{clientName(inv.clientId)}</div></div>
</div>
<div style={{ display: "flex", gap: 10, alignItems: "center" }}>
<span style={{ background: sc.bg, color: sc.text, border: `1px solid ${sc.border}`, padding: "3px 9px", borderRadius: 20, fontSize: 10, fontWeight: 600 }}>{inv.status}</span>
<div style={{ fontWeight: 700, fontSize: 14 }}>{fmt(inv.amount)}</div>
</div>
</div>
);
})}
</div>
<div style={card}>
<div style={{ fontSize: 9, letterSpacing: 3, color: "#333", textTransform: "uppercase", marginBottom: 18, fontWeight: 600 }}>Pending Reminders</div>
{reminders.filter(r => !r.sent).length === 0 && <div style={{ fontSize: 13, color: "#333", padding: "16px 0", textAlign: "center" }}>All clear ✓</div>}
{reminders.filter(r => !r.sent).map(r => (
<div key={r.id} style={{ marginBottom: 14, paddingBottom: 14, borderBottom: "1px solid #181818" }}>
<div style={{ fontSize: 11, color: "#fcd34d", marginBottom: 4, fontWeight: 600 }}>⚠ {r.invoiceId}</div>
<div style={{ fontSize: 12, color: "#666", marginBottom: 10, lineHeight: 1.5 }}>{r.message}</div>
<Btn variant="ghost" style={{ fontSize: 11, padding: "5px 12px" }} onClick={() => sendEmailReminder(r)}>✉ Send Email</Btn>
</div>
))}
</div>
</div>
</div>
)}

{/* ── CLIENTS ── */}
{tab === "Clients" && (
<div>
<div style={{ ...card, marginBottom: 18 }}>
<div style={{ fontSize: 9, letterSpacing: 3, color: "#c9a96e", textTransform: "uppercase", marginBottom: 20, fontWeight: 600 }}>Add New Client</div>
<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 160px", gap: 12 }}>
<FInput label="Name" value={newClient.name} onChange={e => setNewClient({ ...newClient, name: e.target.value })} placeholder="Client name" />
<FInput label="Email" value={newClient.email} onChange={e => setNewClient({ ...newClient, email: e.target.value })} placeholder="email@client.com" />
<FInput label="Rate ($/hr)" type="number" value={newClient.rate} onChange={e => setNewClient({ ...newClient, rate: e.target.value })} placeholder="100" />
</div>
<Btn className="bh" onClick={addClient}>+ Add Client</Btn>
</div>
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))", gap: 14 }}>
{clients.map(c => {
const earned = invoices.filter(i => i.clientId === c.id && i.status === "Paid").reduce((s, i) => s + i.amount, 0);
const hrs = timeLogs.filter(l => l.clientId === c.id).reduce((s, l) => s + l.seconds, 0) / 3600;
const invCount = invoices.filter(i => i.clientId === c.id).length;
return (
<div key={c.id} style={card}>
<div style={{ width: 40, height: 40, borderRadius: 10, background: "#1a1a1a", border: "1px solid rgba(201,169,110,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, marginBottom: 14 }}>{c.name[0]}</div>
<div style={{ fontWeight: 600, fontSize: 15, marginBottom: 3 }}>{c.name}</div>
<div style={{ fontSize: 12, color: "#3a3a3a", marginBottom: 16 }}>{c.email}</div>
<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, paddingTop: 14, borderTop: "1px solid #1a1a1a" }}>
{[["Rate", fmt(c.rate)+"/hr", "#c9a96e"], ["Earned", fmt(earned), "#6ee7b7"], ["Hours", hrs.toFixed(1)+"h", "#f0ece4"]].map(([l, v, col]) => (
<div key={l}><div style={{ fontSize: 8, color: "#2e2e2e", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 4, fontWeight: 600 }}>{l}</div><div style={{ fontWeight: 600, color: col, fontSize: 13 }}>{v}</div></div>
))}
</div>
</div>
);
})}
</div>
</div>
)}

{/* ── INVOICES ── */}
{tab === "Invoices" && (
<div style={{ ...card, padding: 0, overflow: "hidden" }}>
<div style={{ display: "grid", gridTemplateColumns: "90px 1fr 130px 65px 110px 120px 40px", padding: "12px 20px", borderBottom: "1px solid #181818" }}>
{["ID","Description","Client","Hrs","Amount","Status","PDF"].map(h => <div key={h} style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: 2, color: "#2e2e2e", fontWeight: 700 }}>{h}</div>)}
</div>
{invoices.map((inv, i) => {
const sc = STATUS_COLORS[inv.status];
return (
<div key={inv.id} className="rh" style={{ display: "grid", gridTemplateColumns: "90px 1fr 130px 65px 110px 120px 40px", padding: "15px 20px", borderBottom: i < invoices.length-1 ? "1px solid #141414" : "none", alignItems: "center" }}>
<div style={{ fontSize: 11, color: "#c9a96e", fontWeight: 700 }}>{inv.id}</div>
<div><div style={{ fontWeight: 500, fontSize: 13 }}>{inv.description}</div><div style={{ fontSize: 10, color: "#2e2e2e", marginTop: 2 }}>Due {inv.due}</div></div>
<div style={{ fontSize: 12, color: "#444" }}>{clientName(inv.clientId)}</div>
<div style={{ fontSize: 12, color: "#444" }}>{inv.hours}h</div>
<div style={{ fontWeight: 700, fontSize: 14 }}>{fmt(inv.amount)}</div>
<select value={inv.status} onChange={e => setInvoices(invoices.map(x => x.id === inv.id ? { ...x, status: e.target.value } : x))}
style={{ background: sc.bg, color: sc.text, border: `1px solid ${sc.border}`, borderRadius: 20, padding: "4px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer", fontFamily: "'DM Sans',sans-serif", outline: "none" }}>
<option>Paid</option><option>Pending</option><option>Overdue</option>
</select>
<button onClick={() => exportInvoicePDF(inv)} title="Export PDF" style={{ background: "#181818", border: "1px solid #222", borderRadius: 7, padding: "6px 8px", color: "#555", cursor: "pointer", fontSize: 14, lineHeight: 1, transition: "all 0.15s" }}>⬇</button>
</div>
);
})}
</div>
)}

{/* ── TIME TRACKER ── */}
{tab === "Time Tracker" && (
<div>
<div style={{ ...card, textAlign: "center", marginBottom: 16 }}>
<div style={{ fontSize: 9, letterSpacing: 5, color: timerRunning ? "#6ee7b7" : "#2e2e2e", textTransform: "uppercase", marginBottom: 18, fontWeight: 600, transition: "color 0.3s" }}>
{timerRunning ? <span style={{ animation: "blink 1.4s infinite" }}>● Recording</span> : "Session Timer"}
</div>
<div style={{ fontFamily: "'Playfair Display',serif", fontSize: 76, letterSpacing: 6, color: timerRunning ? "#f0ece4" : "#222", marginBottom: 28, transition: "color 0.4s", lineHeight: 1 }}>
{fmtTime(timerSeconds)}
</div>
<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, maxWidth: 440, margin: "0 auto 22px" }}>
<FSelect label="Client" value={timerClient} onChange={e => setTimerClient(e.target.value)}>
<option value="">Select client…</option>
{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
</FSelect>
<FInput label="Task description" value={timerDesc} onChange={e => setTimerDesc(e.target.value)} placeholder="What are you working on?" />
</div>
<div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
{!timerRunning
? <Btn className="bh" onClick={() => setTimerRunning(true)} style={{ padding: "12px 36px", fontSize: 14 }}>▶ Start Timer</Btn>
: <>
<Btn variant="ghost" className="bh" onClick={() => setTimerRunning(false)}>⏸ Pause</Btn>
<Btn variant="green" className="bh" onClick={stopAndLog}>✓ Log Session</Btn>
<Btn variant="danger" className="bh" onClick={() => { setTimerRunning(false); setTimerSeconds(0); }}>✕ Discard</Btn>
</>
}
</div>
</div>

<div style={{ ...card, padding: 0, overflow: "hidden" }}>
<div style={{ display: "grid", gridTemplateColumns: "1fr 150px 110px 100px", padding: "12px 20px", borderBottom: "1px solid #181818" }}>
{["Description","Client","Duration","Date"].map(h => <div key={h} style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: 2, color: "#2e2e2e", fontWeight: 700 }}>{h}</div>)}
</div>
{timeLogs.length === 0 && <div style={{ padding: 32, textAlign: "center", color: "#2e2e2e", fontSize: 13 }}>No sessions yet — start the timer!</div>}
{[...timeLogs].reverse().map((log, i) => (
<div key={log.id} className="rh" style={{ display: "grid", gridTemplateColumns: "1fr 150px 110px 100px", padding: "13px 20px", borderBottom: i < timeLogs.length-1 ? "1px solid #141414" : "none", alignItems: "center" }}>
<div style={{ fontSize: 13, fontWeight: 500 }}>{log.description}</div>
<div style={{ fontSize: 12, color: "#444" }}>{clientName(log.clientId)}</div>
<div style={{ fontSize: 13, color: "#c9a96e", fontWeight: 600, fontFamily: "'Playfair Display',serif" }}>{fmtTime(log.seconds)}</div>
<div style={{ fontSize: 11, color: "#333" }}>{log.date}</div>
</div>
))}
<div style={{ padding: "12px 20px", borderTop: "1px solid #181818", display: "flex", justifyContent: "flex-end", gap: 24 }}>
<span style={{ fontSize: 11, color: "#444" }}>Total: <strong style={{ color: "#c9a96e" }}>{fmtTime(timeLogs.reduce((s, l) => s + l.seconds, 0))}</strong></span>
</div>
</div>
</div>
)}

{/* ── ADD INVOICE ── */}
{tab === "Add Invoice" && (
<div style={{ maxWidth: 500 }}>
<div style={card}>
<h2 style={{ fontFamily: "'Playfair Display',serif", fontSize: 22, marginBottom: 24 }}>New Invoice</h2>
<FSelect label="Client" value={form.clientId} onChange={e => setForm({ ...form, clientId: e.target.value })}>
<option value="">Select a client…</option>
{clients.map(c => <option key={c.id} value={c.id}>{c.name} — {fmt(c.rate)}/hr</option>)}
</FSelect>
<FInput label="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="e.g. Website redesign" />
<FInput label="Hours Worked" type="number" value={form.hours} onChange={e => setForm({ ...form, hours: e.target.value })} placeholder="e.g. 8" />
<FInput label="Due Date" type="date" value={form.due} onChange={e => setForm({ ...form, due: e.target.value })} />
{form.clientId && form.hours && (
<div style={{ background: "rgba(201,169,110,0.06)", border: "1px solid rgba(201,169,110,0.15)", borderRadius: 10, padding: "14px 18px", marginBottom: 18, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
<span style={{ fontSize: 12, color: "#555" }}>Estimated total</span>
<span style={{ fontFamily: "'Playfair Display',serif", fontSize: 22, color: "#c9a96e" }}>
{fmt((parseFloat(form.hours)||0) * (clients.find(c => c.id === parseInt(form.clientId))?.rate || 0))}
</span>
</div>
)}
<Btn className="bh" onClick={addInvoice} style={{ width: "100%", padding: "13px", fontSize: 14 }}>Create Invoice →</Btn>
</div>
</div>
)}

{/* ── REMINDERS ── */}
{tab === "Reminders" && (
<div>
<div style={{ ...card, marginBottom: 18 }}>
<div style={{ fontSize: 9, letterSpacing: 3, color: "#c9a96e", textTransform: "uppercase", marginBottom: 20, fontWeight: 600 }}>Schedule a Reminder</div>
<div style={{ display: "grid", gridTemplateColumns: "150px 1fr 160px", gap: 12 }}>
<FSelect label="Invoice" value={newReminder.invoiceId} onChange={e => setNewReminder({ ...newReminder, invoiceId: e.target.value })}>
<option value="">Invoice…</option>
{invoices.filter(i => i.status !== "Paid").map(i => <option key={i.id} value={i.id}>{i.id} — {clientName(i.clientId)}</option>)}
</FSelect>
<FInput label="Message" value={newReminder.message} onChange={e => setNewReminder({ ...newReminder, message: e.target.value })} placeholder="e.g. Following up on your invoice…" />
<FInput label="Send on" type="date" value={newReminder.dueDate} onChange={e => setNewReminder({ ...newReminder, dueDate: e.target.value })} />
</div>
<Btn className="bh" onClick={addReminder}>+ Schedule Reminder</Btn>
</div>

<div style={{ ...card, padding: 0, overflow: "hidden" }}>
<div style={{ display: "grid", gridTemplateColumns: "100px 1fr 120px 110px 160px", padding: "12px 20px", borderBottom: "1px solid #181818" }}>
{["Invoice","Message","Send Date","Status","Action"].map(h => <div key={h} style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: 2, color: "#2e2e2e", fontWeight: 700 }}>{h}</div>)}
</div>
{reminders.length === 0 && <div style={{ padding: 32, textAlign: "center", color: "#2e2e2e", fontSize: 13 }}>No reminders yet</div>}
{reminders.map((r, i) => (
<div key={r.id} className="rh" style={{ display: "grid", gridTemplateColumns: "100px 1fr 120px 110px 160px", padding: "15px 20px", borderBottom: i < reminders.length-1 ? "1px solid #141414" : "none", alignItems: "center" }}>
<div style={{ fontSize: 11, color: "#c9a96e", fontWeight: 700 }}>{r.invoiceId}</div>
<div style={{ fontSize: 12, color: "#888", lineHeight: 1.4 }}>{r.message}</div>
<div style={{ fontSize: 11, color: "#444" }}>{r.dueDate}</div>
<div>
{r.sent
? <span style={{ fontSize: 10, color: "#6ee7b7", background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)", padding: "3px 10px", borderRadius: 20, fontWeight: 600 }}>✓ Sent</span>
: <span style={{ fontSize: 10, color: "#fcd34d", background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)", padding: "3px 10px", borderRadius: 20, fontWeight: 600 }}>Scheduled</span>
}
</div>
<div>
{!r.sent
? <Btn variant="gold" className="bh" style={{ fontSize: 11, padding: "6px 14px" }} onClick={() => sendEmailReminder(r)}>✉ Send Email</Btn>
: <Btn variant="ghost" className="bh" style={{ fontSize: 11, padding: "6px 14px" }} onClick={() => sendEmailReminder(r)}>Resend</Btn>
}
</div>
</div>
))}
</div>
</div>
)}
</div>

{/* Toast */}
{toast && (
<div style={{ position: "fixed", bottom: 28, left: "50%", transform: "translateX(-50%)", background: toast.type === "success" ? "#0a1f14" : "#161616", border: `1px solid ${toast.type === "success" ? "rgba(16,185,129,0.3)" : "#252525"}`, color: toast.type === "success" ? "#6ee7b7" : "#f0ece4", padding: "11px 24px", borderRadius: 30, fontSize: 13, fontWeight: 500, boxShadow: "0 8px 40px rgba(0,0,0,0.7)", zIndex: 999, whiteSpace: "nowrap", animation: "su 0.25s ease" }}>
{toast.msg}
</div>
)}
</div>
```

);
}