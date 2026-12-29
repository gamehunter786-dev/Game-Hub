
import {
  initializeApp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

/* =====================================
   FIREBASE CONFIGURATION
===================================== */

const firebaseConfig = {
  apiKey: "AIzaSyD25rG6WGZpYyiuT24ycHIcUCCepemvnPI",
  authDomain: "jarvis-connect-816ce.firebaseapp.com",
  projectId: "jarvis-connect-816ce",
  appId: "1:336780686395:web:45fc527df86af6f8e1181e"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const provider = new GoogleAuthProvider();
provider.setCustomParameters({
  prompt: "select_account"
});

let user = null;
let cat = "All";
let syncPromise = null;

/* =====================================
   GAME DATABASE
===================================== */


const GAMES = [
  ["Crazy Street Racer V2.0", "Racing", "🏎️", "#ff2e88,#5b1a8e", "Crazy-street-racer-v2.0", "csr_best"],
  ["Crazy Street Racer", "Racing", "🚗", "#f97316,#7c2d12", "Crazy-street-racer", "csr_best"],
  ["Bike Racing", "Racing", "🏍️", "#ef4444,#7f1d1d", "Bike-Racing"],
  ["Bike Racing V2.0", "Racing", "🔥", "#a855f7,#312e81", "Bike-Racing-v2.0"],
  ["Subway Runner", "Arcade", "🏃", "#22c55e,#0e7490", "Subway-runner", "sr3_best sr_best"],
  ["Subway Runner V2.0", "Arcade", "🚆", "#06b6d4,#155e75", "Subway-runner-v2.0", "sr3_best sr_best"],
  ["Neon Dash", "Arcade", "🔷", "#00c2ff,#3b1fa8", "Geometry-dash", "nd_best"],
  ["Neon Strike", "Shooting", "🔫", "#b91c1c,#1e3a8a", "Shooting-game", "ns_best"],
  ["Galaxy Blaster", "Shooting", "🚀", "#4c1d95,#0891b2", "Galaxy-Blaster", "gb_best"],
  ["Endless Runner", "Arcade", "👟", "#ff7a18,#ff2e88", "Endless-runner"],
  ["2048", "Puzzle", "🔢", "#f59e0b,#92400e", null, null],

  // NEW 21 GAMES
  ["Board Master", "Board", "♟️", "#0f766e,#164e63", "Board-game"],
  ["Brick Breaker", "Arcade", "🧱", "#f97316,#9a3412", "Breakout"],
  ["Casino Royale", "Casino", "🎰", "#be123c,#4c0519", "Casino-game"],
  ["Tap Master", "Casual", "👆", "#7c3aed,#312e81", "Clicker-game"],
  ["Drag & Drop", "Puzzle", "🧩", "#0891b2,#164e63", "Drag-and-drop-game"],
  ["Fashion Designer", "Casual", "👗", "#db2777,#831843", "Dressup-game"],
  ["Game of Life", "Puzzle", "🧬", "#16a34a,#14532d", "Game-of-life"],
  ["Match 3 Mania", "Puzzle", "💎", "#9333ea,#581c87", "Match-3"],
  ["Maze Runner", "Adventure", "🌀", "#0d9488,#134e4a", "Maze-game"],
  ["Memory Match", "Puzzle", "🧠", "#2563eb,#1e3a8a", "Memory-game"],
  ["Super Platformer", "Adventure", "🍄", "#ea580c,#7c2d12", "Platformer"],
  ["Classic Pong", "Sports", "🏓", "#0284c7,#172554", "Pong"],
  ["Puzzle Master", "Puzzle", "🧩", "#a855f7,#581c87", "Puzzle-game"],
  ["Brain Quiz", "Quiz", "❓", "#ca8a04,#713f12", "Quiz-gamd"],
  ["Speed Racing", "Racing", "🏁", "#dc2626,#450a0a", "Racing-game"],
  ["Snake", "Arcade", "🐍", "#16a34a,#064e3b", "Snake"],
  ["Space Shooter", "Shooting", "👾", "#4f46e5,#111827", "Space-shooter"],
  ["Sports Arena", "Sports", "🏆", "#059669,#064e3b", "Sports-game"],
  ["Block Tetris", "Puzzle", "🟦", "#2563eb,#312e81", "Tetris"],
  ["Whack-a-Mole", "Arcade", "🐹", "#d97706,#78350f", "Whack-a-mole"],
  ["Word Master", "Puzzle", "🔤", "#0e7490,#164e63", "Word-game"]

].map(([n, c, i, col, dir, keys]) => ({
  n, c, i, col, dir, keys
}));

const pathOf = g =>
  g.dir ? `${g.dir}/index.html` : "classic.html";

const hidden = new Set();

const $ = selector => document.querySelector(selector);

/* =====================================
   UTILITIES
===================================== */

function parse(value) {
  if (value === null || value === undefined) {
    return undefined;
  }

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function toast(message) {
  const element = $("#toast");

  if (!element) {
    console.log(message);
    return;
  }

  element.textContent = message;
  element.classList.add("on");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    element.classList.remove("on");
  }, 3500);
}

function dataKeys() {
  return Object.keys(localStorage).filter(key =>
    (
      /best|score|coin|point|high|cbr_save|gh_fav/i.test(key)
    ) &&
    !/pass|user|auth|token|account|firebase/i.test(key)
  );
}

/* =====================================
   DATA MERGING
===================================== */

function merge(local, cloud, key) {
  if (local === undefined) return cloud;

  if (cloud === undefined) return local;

  if (key === "gh_fav") {
    return [...new Set([
      ...(Array.isArray(local) ? local : []),
      ...(Array.isArray(cloud) ? cloud : [])
    ])];
  }

  if (
    typeof local === "number" &&
    typeof cloud === "number"
  ) {
    return Math.max(local, cloud);
  }

  if (
    Array.isArray(local) &&
    Array.isArray(cloud)
  ) {
    if (key === "nd_best") {
      return Array.from(
        { length: Math.max(local.length, cloud.length) },
        (_, i) => Math.max(
          Number(local[i]) || 0,
          Number(cloud[i]) || 0
        )
      );
    }

    return [...new Set([...local, ...cloud])];
  }

  if (
    local &&
    cloud &&
    typeof local === "object" &&
    typeof cloud === "object" &&
    !Array.isArray(local) &&
    !Array.isArray(cloud)
  ) {
    const result = { ...cloud };

    for (const k in local) {
      result[k] = merge(local[k], cloud[k], k);
    }

    return result;
  }

  return local;
}

/* =====================================
   FIREBASE CLOUD SAVE
===================================== */

async function sync() {
  if (!user) return false;

  if (syncPromise) {
    return syncPromise;
  }

  const currentUser = user;

  syncPromise = (async () => {
    try {
      const ref = doc(db, "users", currentUser.uid);

      const snapshot = await getDoc(ref);

      const cloud = snapshot.exists()
        ? snapshot.data().data || {}
        : {};

      const data = {};

      const keys = new Set([
        ...dataKeys(),
        ...Object.keys(cloud),
        "gh_fav"
      ]);

      for (const key of keys) {
        const localValue = parse(
          localStorage.getItem(key)
        );

        const cloudValue = parse(cloud[key]);

        const value = merge(
          localValue,
          cloudValue,
          key
        );

        if (value === undefined) continue;

        data[key] =
          typeof value === "string"
            ? value
            : JSON.stringify(value);

        localStorage.setItem(key, data[key]);
      }

      await setDoc(
        ref,
        {
          name: currentUser.displayName || "Player",
          email: currentUser.email || "",
          data,
          updated: Date.now()
        },
        { merge: true }
      );

      return true;

    } catch (error) {
      console.error("Firebase sync error:", error);

      toast(
        "Cloud save failed: " +
        (error.code || error.message)
      );

      return false;

    } finally {
      syncPromise = null;
      render();
    }
  })();

  return syncPromise;
}

/* =====================================
   BEST SCORES
===================================== */

function best(game) {
  let top = 0;
  let unit = "";

  for (const key of (game.keys || "").split(" ").filter(Boolean)) {
    const value = parse(localStorage.getItem(key));

    if (typeof value === "number") {
      top = Math.max(top, value);
    }

    else if (Array.isArray(value)) {
      top = Math.max(top, ...value.map(Number).filter(Number.isFinite));
      unit = "%";
    }

    else if (value && typeof value === "object") {
      top = Math.max(
        top,
        Number(value.best) || 0,
        Number(value.highScore) || 0
      );
    }
  }

  return top ? top + unit : "";
}

/* =====================================
   FAVOURITES
===================================== */

function favs() {
  const value = parse(localStorage.getItem("gh_fav"));

  return Array.isArray(value) ? value : [];
}

function toggleFavourite(name) {
  const list = favs();

  const updated = list.includes(name)
    ? list.filter(item => item !== name)
    : [...list, name];

  localStorage.setItem(
    "gh_fav",
    JSON.stringify(updated)
  );

  render();

  if (user) sync();
}

/* =====================================
   GAME LIST
===================================== */

function visible() {
  return GAMES.filter(game =>
    !hidden.has(pathOf(game))
  );
}

function render() {
  const grid = $("#grid");
  const chips = $("#chips");
  const stats = $("#stats");
  const hello = $("#hello");
  const account = $("#account");

  if (!grid || !chips || !stats) return;

  const list = visible();
  const favouriteList = favs();

  const query = ($("#q")?.value || "")
    .trim()
    .toLowerCase();

  const shown = list.filter(game => {
    const categoryMatch =
      cat === "All" ||
      (
        cat === "Favourites"
          ? favouriteList.includes(game.n)
          : game.c === cat
      );

    const searchMatch =
      `${game.n} ${game.c}`
        .toLowerCase()
        .includes(query);

    return categoryMatch && searchMatch;
  });

  grid.innerHTML = shown.map(game => {
    const score = best(game);

    return `
      <article class="card">

        <button
          class="art"
          data-play="${game.n}"
          style="background:linear-gradient(140deg,${game.col})"
          aria-label="Play ${game.n}"
        >
          <span>${game.i}</span>
        </button>

        <button
          class="fav"
          data-fav="${game.n}"
          aria-label="Favourite ${game.n}"
        >
          ${favouriteList.includes(game.n) ? "★" : "☆"}
        </button>

        <h3>${game.n}</h3>

        <p>
          ${game.c}
          ${score ? " · Best " + score : ""}
        </p>

      </article>
    `;
  }).join("") || "<p>No games found.</p>";

  const categories = [
    "All",
    ...new Set(list.map(game => game.c)),
    "Favourites"
  ];

  chips.innerHTML = categories.map(category => `
    <button
      data-c="${category}"
      aria-pressed="${category === cat}"
    >
      ${category}
    </button>
  `).join("");

  stats.innerHTML = `
    <span>🎮 ${list.length} games</span>
    <span>🏆 ${list.filter(game => best(game)).length} best scores</span>
    <span>${user ? "☁️ Cloud save on" : "💾 This device only"}</span>
  `;

  if (hello) {
    hello.textContent = user
      ? `Welcome back, ${(user.displayName || "Player").split(" ")[0]}!`
      : "Press play. Save your best.";
  }

  if (account) {
    account.textContent = user
      ? "👤 Profile"
      : "Sign in";
  }
}

/* =====================================
   PROFILE
===================================== */

function openProfile() {
  if (!user) return;

  const profile = $("#profile");

  if (!profile) return;

  const pic = $("#pic");

  if (pic) {
    pic.src = user.photoURL || "";
    pic.alt = user.displayName || "Player";
  }

  if ($("#pname")) {
    $("#pname").textContent =
      user.displayName || "Player";
  }

  if ($("#puid")) {
    $("#puid").textContent =
      "User ID: " + user.uid;
  }

  if ($("#scores")) {
    $("#scores").innerHTML =
      GAMES
        .filter(game => best(game))
        .map(game => `
          <li>
            <span>${game.i} ${game.n}</span>
            <b>${best(game)}</b>
          </li>
        `)
        .join("") ||
      "<li>No scores yet. Play a game!</li>";
  }

  if (!profile.open) {
    profile.showModal();
  }
}

/* =====================================
   PLAY GAME
===================================== */

function play(name) {
  const game = GAMES.find(item => item.n === name);

  if (!game) {
    toast("Game not found!");
    return;
  }

  if (game.dir) {
    location.href = pathOf(game);
    return;
  }

  const frame = $("#frame");

  if (!frame) {
    toast("Game frame not found!");
    return;
  }

  $("#gname").textContent = name;
  $("#player").hidden = false;

  frame.onload = () => {
    setTimeout(() => {
      try {
        const document = frame.contentDocument;

        if (!document) return;

        const text = element =>
          element.textContent.trim();

        let element = [
          ...document.querySelectorAll("h3")
        ].find(item => text(item) === name);

        for (
          ;
          element;
          element = element.parentElement
        ) {
          const button = [
            ...element.querySelectorAll("*")
          ].filter(item =>
            text(item).startsWith("Play now")
          ).pop();

          if (button) {
            button.click();
            break;
          }
        }

      } catch (error) {
        console.error("Game loading error:", error);
      }
    }, 200);
  };

  frame.src = "classic.html";
}

/* =====================================
   GAME BUTTON EVENTS
===================================== */

document.addEventListener("click", event => {
  const button = event.target.closest("button");

  if (!button) return;

  const { play: gameName, fav, c } = button.dataset;

  if (gameName) {
    play(gameName);
  }

  else if (fav) {
    toggleFavourite(fav);
  }

  else if (c) {
    cat = c;
    render();
  }
});

/* =====================================
   SEARCH
===================================== */

if ($("#q")) {
  $("#q").addEventListener("input", render);
}

/* =====================================
   RANDOM GAME
===================================== */

if ($("#random")) {
  $("#random").onclick = () => {
    const games = visible();

    if (!games.length) {
      toast("No games available!");
      return;
    }

    const randomGame =
      games[Math.floor(Math.random() * games.length)];

    play(randomGame.n);
  };
}

/* =====================================
   GOOGLE SIGN IN
===================================== */

if ($("#account")) {
  $("#account").onclick = async () => {
    if (user) {
      openProfile();
      return;
    }

    try {
      await signInWithPopup(auth, provider);
      toast("Google login successful!");

    } catch (error) {
      console.error("Login error:", error);

      toast(
        "Login failed: " +
        (error.code || error.message)
      );
    }
  };
}

/* =====================================
   SIGN OUT
===================================== */

if ($("#out")) {
  $("#out").onclick = async () => {
    if (!user) return;

    const saved = await sync();

    if (!saved) {
      toast("Cloud save failed. Please retry.");
      return;
    }

    try {
      await signOut(auth);

      $("#profile")?.close();

      toast("Signed out successfully!");

    } catch (error) {
      toast("Sign out failed: " + error.message);
    }
  };
}

/* =====================================
   CLOSE GAME
===================================== */

if ($("#close")) {
  $("#close").onclick = () => {
    const frame = $("#frame");

    if (frame) {
      frame.onload = null;
      frame.src = "about:blank";
    }

    if ($("#player")) {
      $("#player").hidden = true;
    }

    render();
    sync();
  };
}

/* =====================================
   CLOSE PROFILE
===================================== */

if ($("#pclose")) {
  $("#pclose").onclick = () => {
    $("#profile")?.close();
  };
}

/* =====================================
   DARK / LIGHT THEME
===================================== */

if (localStorage.getItem("gh_theme") === "light") {
  document.documentElement.classList.add("light");
}

if ($("#theme")) {
  $("#theme").onclick = () => {
    const light = document.documentElement.classList.toggle("light");

    localStorage.setItem(
      "gh_theme",
      light ? "light" : "dark"
    );
  };
}

/* =====================================
   FIREBASE AUTH STATE
===================================== */

onAuthStateChanged(auth, async currentUser => {
  user = currentUser;

  if (currentUser) {
    const previousUID =
      localStorage.getItem("gh_uid");

    if (
      previousUID &&
      previousUID !== currentUser.uid
    ) {
      dataKeys().forEach(key =>
        localStorage.removeItem(key)
      );
    }

    localStorage.setItem(
      "gh_uid",
      currentUser.uid
    );

    await sync();
  }

  render();
});

/* =====================================
   PAGE VISIBILITY
===================================== */

window.addEventListener("pageshow", () => {
  render();

  if (user) sync();
});

document.addEventListener(
  "visibilitychange",
  () => {
    if (!document.hidden) {
      render();

      if (user) sync();
    }
  }
);

/* =====================================
   PWA INSTALLATION
===================================== */

let installEvent = null;

const standalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

const ios =
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (
    navigator.platform === "MacIntel" &&
    navigator.maxTouchPoints > 1
  );

function showInstall() {
  if ($("#install")) {
    $("#install").hidden = standalone();
  }
}

window.addEventListener(
  "beforeinstallprompt",
  event => {
    event.preventDefault();

    installEvent = event;

    showInstall();
  }
);

window.addEventListener("appinstalled", () => {
  installEvent = null;

  if ($("#install")) {
    $("#install").hidden = true;
  }

  toast("App installed! Open it from your home screen.");
});

if ($("#install")) {
  $("#install").onclick = async () => {
    if (installEvent) {
      installEvent.prompt();

      await installEvent.userChoice;

      installEvent = null;

      showInstall();

    } else if (ios) {
      toast(
        'Tap the Share button, then "Add to Home Screen".'
      );

    } else {
      toast(
        'Open browser menu (⋮) and tap "Install app".'
      );
    }
  };
}

showInstall();

/* =====================================
   SERVICE WORKER
===================================== */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .catch(error => {
        console.error(
          "Service worker error:",
          error
        );
      });
  });
}

/* =====================================
   INITIAL RENDER
===================================== */

render();

console.log("🎮 GAME HUB successfully initialized!");
