// PATAKITU - LOST AND FOUND SYSTEM

// DATABASE STORAGE
const DB = "patakitu_items";
const USERS = "patakitu_users";
const SESSION = "patakitu_session";
const CLAIMS = "patakitu_claims";

// HTML SELECTOR
const $ = selector => document.querySelector(selector);

// READ DATA
function read(key, fallback = []) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
}

// SAVE DATA
function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

// SUPABASE USER SESSION

let currentUser = null;

function getUser() {
    return currentUser;
}

// SUPABASE CONFIGURATION

const SUPABASE_URL = "https://eeeztofwcnstsccadnwz.supabase.co";

const SUPABASE_ANON_KEY = "WEKA_SUPABASE_ANON_KEY_YAKO_HAPAeyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVlZXp0b2Z3Y25zdHNjY2Fkbnd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1NDU4MTIsImV4cCI6MjExMzEyMTgxMn0.Of76SWOyOe_mqRyWRAO7uAHeudaro3lIyVKF2OKswJ8";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// LOAD CURRENT USER
async function loadCurrentUser() {

    const { data: { session }, error } =
        await supabaseClient.auth.getSession();

    if (error) {
        console.error("Session error:", error.message);
        currentUser = null;
        return;
    }

    if (!session) {
        currentUser = null;
        return;
    }

    const { data: profile, error: profileError } =
        await supabaseClient
            .from("profiles")
            .select("*")
            .eq("id", session.user.id)
            .single();

    if (profileError) {
        console.error("Profile error:", profileError.message);
        currentUser = null;
        return;
    }

    currentUser = {
        id: session.user.id,
        name: profile.full_name,
        email: profile.email,
        phone: profile.phone,
        role: profile.role
    };
}

// GET ITEMS
function getItems() {
    return read(DB);
}

// GET USERS
function getUsers() {
    return read(USERS);
}

// ESCAPE HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}



// NAVIGATION BAR

function navigation() {

    const user = getUser();

    return `
        <header class="topbar">

            <nav class="nav">

                <a href="index.html" class="brand">
                    Pata<span>Kitu</span>.
                </a>

                <div class="navlinks">

                    <a href="index.html">Home</a>

                    <a href="browse.html">Browse Items</a>

                    <a href="report-lost.html">Report Lost</a>

                    <a href="report-found.html">Report Found</a>

                    ${
                        user?.role === "admin"
                        ? `<a href="admin.html">Admin</a>`
                        : ""
                    }

                </div>

                <div class="navright">

                    ${
                        user
                        ? `
                            <span class="user-chip">
                                ${escapeHTML(user.name)}
                            </span>

                            <button class="btn outline small"
                                    id="logoutBtn">
                                Logout
                            </button>
                        `
                        : `
                            <a href="login.html"
                               class="btn outline small">
                                Login
                            </a>

                            <a href="register.html"
                               class="btn primary small">
                                Register
                            </a>
                        `
                    }

                </div>

            </nav>

        </header>
    `;
}

// ========================================
// FOOTER
// ========================================

function footer() {

    return `
        <footer class="footer">

            <strong>PataKitu</strong>

            <p>
                Campus & Community Lost and Found Management System
            </p>

            <p>
                Helping people find and recover their belongings.
            </p>

            <small>
                © 2026 PataKitu. All Rights Reserved.
            </small>

        </footer>
    `;
}

// ========================================
// MAIN PAGE LAYOUT
// ========================================

function renderPage(content) {

    $("#app").innerHTML =
        navigation() +
        content +
        footer();

    const logout = $("#logoutBtn");

    if (logout) {

        logout.addEventListener("click", async () => {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    currentUser = null;

    location.href = "index.html";

});

    }
}

// ========================================
// ITEM CARD
// ========================================

function itemCard(item) {

    const image = item.image
        ? `<img src="${item.image}" alt="${escapeHTML(item.title)}">`
        : item.type === "lost" ? "🔎" : "📦";

    return `

        <article class="card">

            <div class="item-image">
                ${image}
            </div>

            <div class="card-body">

                <div class="meta">

                    <span class="pill ${item.type}">
                        ${item.type.toUpperCase()}
                    </span>

                    <span class="pill">
                        ${escapeHTML(item.category)}
                    </span>

                </div>

                <h3>
                    ${escapeHTML(item.title)}
                </h3>

                <p class="muted">
                    📍 ${escapeHTML(item.location)}
                </p>

                <p class="muted">
                    📅 ${escapeHTML(item.date)}
                </p>

                <div class="card-actions">

                    <span class="muted">
                        ${escapeHTML(item.region)}
                    </span>

                    <a class="btn light small"
                       href="item.html?id=${encodeURIComponent(item.id)}">

                        View Details →

                    </a>

                </div>

            </div>

        </article>

    `;
}

// ========================================
// APPROVED ITEMS
// ========================================

function getApprovedItems() {

    return getItems().filter(item =>

        item.status === "approved" ||
        item.status === "returned"

    );

}

// ========================================
// HOME PAGE
// ========================================

function homePage() {

    const all = getItems();

    const recent = getApprovedItems()
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 3);

    const lost = all.filter(item =>
        item.type === "lost" &&
        item.status !== "rejected"
    ).length;

    const found = all.filter(item =>
        item.type === "found" &&
        item.status !== "rejected"
    ).length;

    const returned = all.filter(item =>
        item.status === "returned"
    ).length;

    renderPage(`

        <main class="container">

            <section class="hero">

                <div>

                    <div class="eyebrow">
                        Lost Something? Found Something?
                    </div>

                    <h1>
                        Let's Help It Find Its Way Home.
                    </h1>

                    <p>
                        PataKitu connects people who have lost
                        belongings with people who have found
                        them around IAA Arusha Campus and
                        the surrounding community.
                    </p>

                    <form class="hero-search" id="homeSearch">

                        <input
                            type="text"
                            id="searchHome"
                            placeholder="Search for phone, wallet, ID..."
                        >

                        <button class="btn primary">
                            Search
                        </button>

                    </form>

                    <div style="margin-top:15px;display:flex;gap:10px;flex-wrap:wrap">

                        <a href="report-lost.html"
                           class="btn"
                           style="background:white;color:#1769aa">

                            + Report Lost Item

                        </a>

                        <a href="report-found.html"
                           class="btn"
                           style="background:#ffffff20;color:white">

                            Report Found Item

                        </a>

                    </div>

                </div>

                <div class="hero-art">

                    <div class="emoji">🧭</div>

                    <h3>
                        Every Item Has a Way Home
                    </h3>

                    <p>
                        Search. Connect. Recover.
                    </p>

                </div>

            </section>

            <div class="stats">

                <div class="stat">
                    <strong>${lost}</strong>
                    <span>Lost Items</span>
                </div>

                <div class="stat">
                    <strong>${found}</strong>
                    <span>Found Items</span>
                </div>

                <div class="stat">
                    <strong>${returned}</strong>
                    <span>Items Returned</span>
                </div>

            </div>

            <div class="section-head">

                <div>
                    <h2>Recently Reported Items</h2>
                    <p>Latest reports from the community.</p>
                </div>

                <a href="browse.html"
                   class="btn outline small">
                    View All →
                </a>

            </div>

            <div class="grid">

                ${
                    recent.length
                    ? recent.map(itemCard).join("")
                    : `<div class="panel empty">
                        No items reported yet.
                       </div>`
                }

            </div>

        </main>

    `);

    $("#homeSearch").addEventListener("submit", event => {

        event.preventDefault();

        const query = $("#searchHome").value;

        location.href =
            "browse.html?q=" + encodeURIComponent(query);

    });

}

// ========================================
// REPORT ITEM PAGE
// ========================================

const categories = [

    "Electronics",
    "Wallet / Bag",
    "Books / Documents",
    "Identity cards",
    "Keys",
    "Clothing",
    "Jewellery",
    "Other"

];

function reportPage(type) {

    const isLost = type === "lost";

    renderPage(`

        <main class="container">

            <div class="page-title">

                <h1>
                    ${isLost ? "Report Lost Item" : "Report Found Item"}
                </h1>

                <p>
                    Enter accurate information about the item.
                </p>

            </div>

            <div class="panel">

                <form id="reportForm">

                    <div class="form-grid">

                        <div class="field">

                            <label>Item Name *</label>

                            <input
                                name="title"
                                required
                                maxlength="70"
                                placeholder="e.g. Black Samsung Phone"
                            >

                        </div>

                        <div class="field">

                            <label>Category *</label>

                            <select name="category" required>

                                <option value="">
                                    Select Category
                                </option>

                                ${categories.map(category => `
                                    <option value="${category}">
                                        ${category}
                                    </option>
                                `).join("")}

                            </select>

                        </div>

                        <div class="field">

                            <label>
                                ${isLost ? "Where did you lose it?" : "Where did you find it?"}
                            </label>

                            <input
                                name="location"
                                required
                                placeholder="e.g. IAA Library"
                            >

                        </div>

                        <div class="field">

                            <label>Region *</label>

                            <select name="region" required>

                                <option value="">Select Region</option>

                                ${[
                                    "Arusha",
                                    "Dar es Salaam",
                                    "Kilimanjaro",
                                    "Manyara",
                                    "Dodoma",
                                    "Mwanza",
                                    "Tanga",
                                    "Other"
                                ].map(region => `
                                    <option>${region}</option>
                                `).join("")}

                            </select>

                        </div>

                        <div class="field">

                            <label>Date *</label>

                            <input
                                type="date"
                                name="date"
                                required
                                max="${new Date().toISOString().slice(0,10)}"
                            >

                        </div>

                        <div class="field">

                            <label>Contact Phone *</label>

                            <input
                                name="contact"
                                type="tel"
                                pattern="[0-9]{10}"
                                maxlength="10"
                                inputmode="numeric"
                                placeholder="0712345678"
                                required
                            >

                            <span class="hint">
                                Enter a 10-digit phone number.
                            </span>

                        </div>

                        <div class="field full">

                            <label>Description *</label>

                            <textarea
                                name="description"
                                required
                                minlength="10"
                                maxlength="600"
                                placeholder="Describe the item..."
                            ></textarea>

                        </div>

                        <div class="field full">

                            <label>Upload Item Photo</label>

                            <input
                                type="file"
                                name="image"
                                accept="image/png,image/jpeg,image/webp"
                            >

                            <span class="hint">
                                Maximum image size is 1.5 MB.
                            </span>

                        </div>

                    </div>

                    <div id="formMessage"></div>

                    <div class="form-actions">

                        <button class="btn primary">
                            Submit Report
                        </button>

                        <a href="browse.html"
                           class="btn outline">
                            Cancel
                        </a>

                    </div>

                </form>

            </div>

        </main>

    `);

    $("#reportForm").addEventListener("submit", async event => {

        event.preventDefault();

        const user = getUser();

        if (!user) {

            alert("Please login before submitting a report.");

            location.href = "login.html";

            return;

        }

        const form = event.currentTarget;

        const data = new FormData(form);

        const file = data.get("image");

        let image = "";

        if (file && file.size > 0) {

            if (file.size > 1.5 * 1024 * 1024) {

                $("#formMessage").innerHTML = `
                    <div class="notice error">
                        Image must be smaller than 1.5 MB.
                    </div>
                `;

                return;

            }

            image = await new Promise((resolve, reject) => {

                const reader = new FileReader();

                reader.onload = () => resolve(reader.result);

                reader.onerror = reject;

                reader.readAsDataURL(file);

            });

        }

        const allItems = getItems();

        const newItem = {

            id: "PK" + Date.now(),

            title: data.get("title").trim(),

            type: type,

            category: data.get("category"),

            location: data.get("location").trim(),

            region: data.get("region"),

            date: data.get("date"),

            contact: data.get("contact"),

            description: data.get("description").trim(),

            image: image,

            status: "pending",

            reporter: user.email,

            createdAt: Date.now()

        };

        allItems.push(newItem);

        save(DB, allItems);

        $("#formMessage").innerHTML = `
            <div class="notice success">
                Your report has been submitted successfully.
                It is waiting for administrator approval.
            </div>
        `;

        form.reset();

    });

}

// ========================================
// BROWSE AND SEARCH ITEMS
// ========================================

function browsePage() {

    const initialQuery =
        new URLSearchParams(location.search).get("q") || "";

    renderPage(`

        <main class="container">

            <div class="page-title">

                <h1>Browse Items</h1>

                <p>
                    Search and filter lost and found reports.
                </p>

            </div>

            <div class="panel">

                <div class="filters">

                    <input
                        id="search"
                        class="filter-input"
                        placeholder="Search item..."
                        value="${escapeHTML(initialQuery)}"
                    >

                    <select id="type" class="filter-input">

                        <option value="">All Reports</option>

                        <option value="lost">Lost Items</option>

                        <option value="found">Found Items</option>

                    </select>

                    <select id="category" class="filter-input">

                        <option value="">All Categories</option>

                        ${categories.map(category => `
                            <option>${category}</option>
                        `).join("")}

                    </select>

                    <select id="region" class="filter-input">

                        <option value="">All Regions</option>

                        ${[
                            "Arusha",
                            "Dar es Salaam",
                            "Kilimanjaro",
                            "Manyara",
                            "Dodoma",
                            "Mwanza",
                            "Tanga",
                            "Other"
                        ].map(region => `
                            <option>${region}</option>
                        `).join("")}

                    </select>

                </div>

                <p id="resultCount" class="muted"></p>

            </div>

            <div class="grid" id="results" style="margin-top:20px"></div>

        </main>

    `);

    function filterItems() {

        const query = $("#search").value.toLowerCase();

        const type = $("#type").value;

        const category = $("#category").value;

        const region = $("#region").value;

        const results = getApprovedItems().filter(item => {

            const text = (
                item.title + " " +
                item.description + " " +
                item.location
            ).toLowerCase();

            return (

                (!query || text.includes(query)) &&

                (!type || item.type === type) &&

                (!category || item.category === category) &&

                (!region || item.region === region)

            );

        });

        $("#resultCount").textContent =
            results.length + " item(s) found";

        $("#results").innerHTML = results.length

            ? results.map(itemCard).join("")

            : `
                <div class="panel empty">

                    <div style="font-size:40px">🔍</div>

                    <h3>No Matching Items</h3>

                    <p>Try another search or filter.</p>

                </div>
            `;

    }

    ["search", "type", "category", "region"].forEach(id => {

        $("#" + id).addEventListener("input", filterItems);

    });

    filterItems();

}

// ========================================
// ITEM DETAILS
// ========================================

function itemDetailsPage() {

    const id =
        new URLSearchParams(location.search).get("id");

    const item = getItems().find(x => x.id === id);

    const user = getUser();

    if (!item) {

        renderPage(`
            <main class="container">
                <div class="panel empty">
                    <h2>Item Not Found</h2>
                    <a href="browse.html" class="btn primary">
                        Browse Items
                    </a>
                </div>
            </main>
        `);

        return;

    }

    if (
        item.status === "pending" &&
        user?.role !== "admin" &&
        user?.email !== item.reporter
    ) {

        renderPage(`
            <main class="container">
                <div class="panel empty">
                    This report is awaiting approval.
                </div>
            </main>
        `);

        return;

    }

    const picture = item.image

        ? `<img src="${item.image}" alt="${escapeHTML(item.title)}">`

        : "📦";

    renderPage(`

        <main class="container">

            <p>
                <a href="browse.html" class="muted">
                    ← Back to Browse
                </a>
            </p>

            <div class="panel item-layout">

                <div class="detail-image">
                    ${picture}
                </div>

                <div>

                    <div class="meta">

                        <span class="pill ${item.type}">
                            ${item.type.toUpperCase()}
                        </span>

                        <span class="pill">
                            ${escapeHTML(item.category)}
                        </span>

                        <span class="pill ${
                            item.status === "returned"
                            ? "found"
                            : "pending"
                        }">
                            ${item.status.toUpperCase()}
                        </span>

                    </div>

                    <h1 style="color:var(--dark)">
                        ${escapeHTML(item.title)}
                    </h1>

                    <p>
                        ${escapeHTML(item.description)}
                    </p>

                    <div class="notice">

                        📍 <strong>Location:</strong>
                        ${escapeHTML(item.location)},
                        ${escapeHTML(item.region)}

                        <br>

                        📅 <strong>Date:</strong>
                        ${escapeHTML(item.date)}

                    </div>

                    <p>
                        <strong>Contact:</strong>
                        ${escapeHTML(item.contact)}
                    </p>

                    <p class="muted">
                        Verify ownership carefully before handing
                        over any item.
                    </p>

                    ${
                        user
                        ? `
                            <button id="claimBtn"
                                    class="btn primary">
                                This Item May Be Mine - Claim
                            </button>
                        `
                        : `
                            <a href="login.html"
                               class="btn primary">
                                Login to Submit Claim
                            </a>
                        `
                    }

                    <div id="claimMessage"></div>

                </div>

            </div>

        </main>

    `);

    $("#claimBtn")?.addEventListener("click", () => {

        const claims = read(CLAIMS);

        if (user.email === item.reporter) {

            $("#claimMessage").innerHTML = `
                <div class="notice">
                    You submitted this report.
                </div>
            `;

            return;

        }

        const existing = claims.some(claim =>
            claim.itemId === item.id &&
            claim.user === user.email
        );

        if (existing) {

            $("#claimMessage").innerHTML = `
                <div class="notice">
                    You have already submitted a claim.
                </div>
            `;

            return;

        }

        claims.push({

            id: "CL" + Date.now(),

            itemId: item.id,

            user: user.email,

            name: user.name,

            status: "pending",

            createdAt: Date.now()

        });

        save(CLAIMS, claims);

        $("#claimMessage").innerHTML = `
            <div class="notice success">
                Your claim has been submitted successfully.
                The ownership must be verified.
            </div>
        `;

    });

}

// ========================================
// USER REGISTRATION
// ========================================

function registerPage() {

    renderPage(`

        <main class="container auth-wrap">

            <div class="page-title">

                <h1>Create Account</h1>

                <p>Join the PataKitu community.</p>

            </div>

            <div class="panel">

                <form id="registerForm">

                    <div class="field">

                        <label>Full Name</label>

                        <input
                            name="name"
                            required
                            maxlength="70"
                        >

                    </div>

                    <div class="field" style="margin-top:15px">

                        <label>Email Address</label>

                        <input
                            type="email"
                            name="email"
                            required
                        >

                    </div>

                    <div class="field" style="margin-top:15px">

                        <label>Phone Number</label>

                        <input
                            name="phone"
                            pattern="[0-9]{10}"
                            maxlength="10"
                            required
                            placeholder="0712345678"
                        >

                    </div>

                    <div class="field" style="margin-top:15px">

                        <label>Password</label>

                        <input
                            type="password"
                            name="password"
                            minlength="6"
                            required
                        >

                    </div>

                    <div id="registerMessage"></div>

                    <div class="form-actions">

                        <button class="btn primary">
                            Register
                        </button>

                        <a href="login.html"
                           class="btn outline">
                            Login
                        </a>

                    </div>

                </form>

            </div>

        </main>

    `);

    $("#registerForm").addEventListener("submit", async event => {

    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const name = data.get("name").trim();
    const email = data.get("email").trim().toLowerCase();
    const phone = data.get("phone").trim();
    const password = data.get("password");

    const button = form.querySelector("button");

    button.disabled = true;
    button.textContent = "Registering...";

    try {

        const { data: authData, error } =
            await supabaseClient.auth.signUp({

                email: email,

                password: password,

                options: {
                    data: {
                        full_name: name,
                        phone: phone
                    }
                }

            });

        if (error) {
            throw error;
        }

        
        if (authData.session) {

            await loadCurrentUser();

            location.href = "index.html";

        } else {

            $("#registerMessage").innerHTML = `
                <div class="notice success">
                    Account created successfully.
                    Please check your email to verify your account
                    before logging in.
                </div>
            `;

            form.reset();

        }

    } catch (error) {

        $("#registerMessage").innerHTML = `
            <div class="notice error">
                ${escapeHTML(error.message)}
            </div>
        `;

    } finally {

        button.disabled = false;
        button.textContent = "Register";

    }
    
    });
}
// ========================================
// USER LOGIN
// ========================================

function loginPage() {

    renderPage(`

        <main class="container auth-wrap">

            <div class="page-title">

                <h1>Welcome Back</h1>

                <p>Login to your PataKitu account.</p>

            </div>

            <div class="panel">

                <form id="loginForm">

                    <div class="field">

                        <label>Email Address</label>

                        <input
                            type="email"
                            name="email"
                            required
                        >

                    </div>

                    <div class="field" style="margin-top:15px">

                        <label>Password</label>

                        <input
                            type="password"
                            name="password"
                            required
                        >

                    </div>

                    <div id="loginMessage"></div>

                    <div class="form-actions">

                        <button class="btn primary">
                            Login
                        </button>

                        <a href="register.html"
   class="btn outline">
    Create Account
</a>

                    </div>

                </form>

            </div>

        </main>

    `);

    $("#loginForm").addEventListener("submit", async event => {

    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    const email = data.get("email").trim().toLowerCase();
    const password = data.get("password");

    const button = form.querySelector("button");

    button.disabled = true;
    button.textContent = "Logging in...";

    try {

        const { data: loginData, error } =
            await supabaseClient.auth.signInWithPassword({

                email: email,
                password: password

            });

        if (error) {
            throw error;
        }

        await loadCurrentUser();

        if (!getUser()) {
            throw new Error("User profile could not be loaded.");
        }

        location.href = "index.html";

    } catch (error) {

        $("#loginMessage").innerHTML = `
            <div class="notice error">
                ${escapeHTML(error.message)}
            </div>
        `;

    } finally {

        button.disabled = false;
        button.textContent = "Login";

    }

});

}

// ========================================
// PAGE ROUTING
// ========================================

document.addEventListener("DOMContentLoaded", async () => {
    await loadCurrentUser();
    const page = document.body.dataset.page;

    switch (page) {
        case "home":
            homePage();
            break;

        case "browse":
            browsePage();
            break;

        case "report-lost":
            reportPage("lost");
            break;

        case "report-found":
            reportPage("found");
            break;

        case "item":
            itemDetailsPage();
            break;

        case "register":
            registerPage();
            break;

        case "login":
            loginPage();
            break;

        default:
            console.error("Page not recognized:", page);

    }
});