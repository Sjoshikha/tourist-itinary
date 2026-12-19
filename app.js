const STORAGE = {
  users: "tripcom_users",
  session: "tripcom_session",
  visits: "tripcom_visits",
  favorites: "tripcom_favorites",
  reviews: "tripcom_reviews",
  owner: "tripcom_owner",
  mapsKey: "tripcom_maps_key",
};

const demoPlaces = [
  {
    id: "lake-gardens", name: "Lake Gardens", category: "Nature & gardens", address: "Old Town · 1.2 km away",
    rating: 4.8, reviews: 2840, price: 0, open: "06:00", close: "18:30", busiest: "Weekends, 9–11 AM",
    image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=82",
    description: "A peaceful green escape where winding paths meet quiet water. Come for the morning light, stay for a slow walk beneath the trees.",
    highlights: ["🌿 Riverside paths", "🕰 Open until 6:30 PM", "♿ Accessible paths"], group: "family", maxPeople: 8,
  },
  {
    id: "heritage-house", name: "The Heritage House", category: "History & culture", address: "Arts Quarter · 2.4 km away",
    rating: 4.7, reviews: 1216, price: 12, open: "09:30", close: "17:00", busiest: "Saturday afternoons",
    image: "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1000&q=82",
    description: "Step inside a lovingly preserved home filled with local stories, thoughtful exhibits, and a beautiful little courtyard café.",
    highlights: ["🏛 Local history", "☕ Courtyard café", "🎟 From $12 per person"], group: "family", maxPeople: 6,
  },
  {
    id: "cliffside-lookout", name: "Cliffside Lookout", category: "Scenic viewpoint", address: "North Ridge · 4.1 km away",
    rating: 4.9, reviews: 935, price: 0, open: "07:00", close: "20:00", busiest: "Sunset, 5–7 PM",
    image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=82",
    description: "A short, rewarding climb opens onto sweeping views across the valley. Bring a camera and leave a little time to enjoy the quiet.",
    highlights: ["🌄 Valley views", "🥾 Easy 20-minute trail", "🕰 Open until 8:00 PM"], group: "couples", maxPeople: 6,
  },
  {
    id: "old-market", name: "Old Market Lane", category: "Food & local life", address: "Market District · 3.0 km away",
    rating: 4.6, reviews: 1754, price: 0, open: "08:00", close: "19:00", busiest: "Lunch, 12–2 PM",
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=82",
    description: "A lively neighborhood market with family-run kitchens, seasonal produce, and little shops that have been here for generations.",
    highlights: ["🥐 Local food stalls", "🛍 Independent shops", "👨‍👩‍👧 Family-friendly"], group: "family", maxPeople: 8,
  },
  {
    id: "botanical-conservatory", name: "Botanical Conservatory", category: "Nature & gardens", address: "Garden Hill · 5.2 km away",
    rating: 4.8, reviews: 2031, price: 8, open: "10:00", close: "16:30", busiest: "Weekday mornings",
    image: "https://images.unsplash.com/photo-1497250681960-ef046c08a56e?auto=format&fit=crop&w=1000&q=82",
    description: "Wander through glasshouses full of rare tropical plants, fragrant blooms, and little corners made for taking a breath.",
    highlights: ["🌺 Five themed glasshouses", "🎟 From $8 per person", "☂ Lovely on rainy days"], group: "couples", maxPeople: 4,
  },
  {
    id: "riverfront-art", name: "Riverfront Art Walk", category: "Art & culture", address: "South Quay · 3.7 km away",
    rating: 4.5, reviews: 662, price: 0, open: "All day", close: "All day", busiest: "Late afternoon",
    image: "https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=1000&q=82",
    description: "Follow a gentle riverside route past large-scale murals, pop-up exhibitions, and a few inviting places to stop for a drink.",
    highlights: ["🎨 Outdoor installations", "🚶 Flat walking route", "🆓 Free to explore"], group: "couples", maxPeople: 6,
  },
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
let selectedRole = "tourist";
let currentUser = null;
let currentPage = "home";
let activePlace = null;
let selectedReviewRating = 0;
let toastTimer;
let activeFilters = { people: "any", group: "any", maxPrice: 100, type: "any" };
let googlePlaces = null;
let googlePlacesEnabled = false;
let reviewPromptScheduled = false;

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Could not read ${key} from local storage.`, error);
    return fallback;
  }
}
function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Could not save ${key} to local storage.`, error);
    showToast("Your browser couldn't save this change.");
  }
}
function getVisits() { return readStore(STORAGE.visits, []); }
function getReviews() { return readStore(STORAGE.reviews, []); }
function ownerStorageKey(email) { return `${STORAGE.owner}:${email}`; }
function getOwner(email = currentUser?.email) {
  const saved = readStore(ownerStorageKey(email), null);
  if (saved) return saved;
  const previous = readStore(STORAGE.owner, null);
  return previous?.email === email ? previous : {};
}
function saveOwner(owner, email = currentUser?.email) {
  writeStore(ownerStorageKey(email), { ...owner, email });
}
function registeredOwnerPlaces() {
  return readStore(STORAGE.users, [])
    .filter((user) => user.role === "owner")
    .map((user) => {
      const owner = getOwner(user.email);
      const id = `owner:${user.email}`;
      const reviews = getReviews().filter((review) => review.placeId === id);
      const average = reviews.length ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length : 0;
      return {
        id,
        ownerEmail: user.email,
        name: owner.name || user.placeName || "Local place",
        category: "Locally owned place",
        address: owner.location || user.placeLocation || "Location not provided",
        rating: average,
        reviews: reviews.length,
        price: Number.isFinite(Number(owner.price)) ? Number(owner.price) : null,
        open: owner.open || "09:00",
        close: owner.close || "18:00",
        ownerStatus: owner.status || "Open",
        image: demoPlaces[0].image,
        description: `${owner.name || user.placeName || "This local business"} welcomes visitors to ${owner.location || user.placeLocation || "the neighborhood"}. Check the opening hours before you set out.`,
        highlights: ["📍 Owner-listed location", "🕰 Hours shared by the owner", "🎟 Confirm ticket details with the venue"],
        group: "any",
        maxPeople: null,
      };
    });
}
function userVisits() {
  const email = currentUser?.email;
  return getVisits().filter((visit) => visit.email === email);
}
function userFavorites() { return readStore(STORAGE.favorites, []); }
function allPlaces() { return [...(googlePlaces || demoPlaces), ...registeredOwnerPlaces()]; }
function escapeHtml(text = "") {
  return String(text).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function showAccount(role) {
  selectedRole = role;
  $("#segmentView").classList.add("hidden");
  $("#accountView").classList.remove("hidden");
  $("#accountEyebrow").textContent = role === "owner" ? "FOR LOCAL PLACE OWNERS" : "YOUR NEXT ADVENTURE";
  $("#accountHeading").textContent = role === "owner" ? "Welcome, place maker." : "Welcome back.";
  $("#accountDescription").textContent = role === "owner" ? "Share your place with people looking for somewhere special." : "Sign in to pick up where you left off.";
  $("#ownerSignupFields").classList.toggle("hidden", role !== "owner");
  $("#signupForm [name=placeName]").required = role === "owner";
  $("#signupForm [name=placeLocation]").required = role === "owner";
  setAuthMode("login");
}
function setAuthMode(mode) {
  $$(".auth-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.mode === mode));
  $("#loginForm").classList.toggle("hidden", mode !== "login");
  $("#signupForm").classList.toggle("hidden", mode !== "signup");
  $("#verifyForm").classList.add("hidden");
  $("#authTabs").classList.remove("hidden");
  $("#accountHeading").textContent = mode === "login"
    ? (selectedRole === "owner" ? "Welcome, place maker." : "Welcome back.")
    : (selectedRole === "owner" ? "Let’s meet your place." : "Let’s get exploring.");
  $("#accountDescription").textContent = mode === "login"
    ? "Sign in to pick up where you left off."
    : "A few details and you’ll be ready to go.";
  $("#loginNote").textContent = "";
  $("#signupNote").textContent = "";
}

function currentSession() { return readStore(STORAGE.session, null); }
function startSession(user) {
  currentUser = user;
  writeStore(STORAGE.session, { email: user.email, role: user.role });
  $("#authScreen").classList.add("hidden");
  $("#appShell").classList.remove("hidden");
  setIdentity();
  renderPage("home");
  loadGooglePlacesIfConfigured();
}
function setIdentity() {
  const displayName = currentUser?.firstName || "Guest";
  $("#headerName").textContent = displayName;
  $("#avatarInitials").textContent = displayName.slice(0, 1).toUpperCase();
}
function resumeSession() {
  const session = currentSession();
  if (!session) return;
  const user = readStore(STORAGE.users, []).find((item) => item.email === session.email);
  if (user) startSession(user);
  else localStorage.removeItem(STORAGE.session);
}

$("#guestButton").addEventListener("click", () => startSession({ firstName: "Explorer", lastName: "", email: "guest@trip.local", mobile: "", role: "tourist", guest: true }));
$$(".segment-card").forEach((button) => button.addEventListener("click", () => showAccount(button.dataset.role)));
$("#backToSegments").addEventListener("click", () => {
  $("#accountView").classList.add("hidden");
  $("#segmentView").classList.remove("hidden");
});
$$(".auth-tab").forEach((tab) => tab.addEventListener("click", () => setAuthMode(tab.dataset.mode)));
$("#editSignup").addEventListener("click", () => setAuthMode("signup"));

$("#loginForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const email = String(form.get("email")).trim().toLowerCase();
  const user = readStore(STORAGE.users, []).find((item) => item.email === email && item.password === form.get("password") && item.role === selectedRole);
  if (!user) {
    $("#loginNote").textContent = "We couldn’t find an account with those details. Please check and try again.";
    return;
  }
  startSession(user);
});

let pendingSignup = null;
$("#signupForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const email = String(form.get("email")).trim().toLowerCase();
  const users = readStore(STORAGE.users, []);
  if (users.some((user) => user.email === email)) {
    $("#signupNote").textContent = "There’s already an account with that email. Try logging in instead.";
    return;
  }
  pendingSignup = {
    firstName: String(form.get("firstName")).trim(),
    lastName: String(form.get("lastName")).trim(),
    mobile: String(form.get("mobile")).trim(),
    email,
    password: String(form.get("password")),
    role: selectedRole,
    placeName: String(form.get("placeName") || "").trim(),
    placeLocation: String(form.get("placeLocation") || "").trim(),
  };
  $("#verifyEmail").textContent = email;
  $("#signupForm").classList.add("hidden");
  $("#authTabs").classList.add("hidden");
  $("#verifyForm").classList.remove("hidden");
  $("#accountHeading").textContent = "One last little step.";
  $("#accountDescription").textContent = "Verify your email address to finish setting up your account.";
  $("#demoCodeNotice").classList.remove("hidden");
  $("#demoCodeNotice").textContent = "Demo mode: enter 246810 to verify. Connect an email verification service before production.";
});
$("#verifyForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const code = String(new FormData(event.currentTarget).get("code")).trim();
  if (code !== "246810") {
    $("#verifyNote").textContent = "That code doesn’t match. In demo mode, use 246810.";
    return;
  }
  if (!pendingSignup) {
    $("#verifyNote").textContent = "Your sign-up details have expired. Please start again.";
    return;
  }
  const users = readStore(STORAGE.users, []);
  if (users.some((user) => user.email === pendingSignup.email)) {
    $("#verifyNote").textContent = "This email already has an account. Please log in.";
    return;
  }
  const user = { ...pendingSignup, emailVerified: true };
  users.push(user);
  writeStore(STORAGE.users, users);
  if (user.role === "owner") {
    saveOwner({ name: user.placeName, location: user.placeLocation, open: "09:00", close: "18:00", status: "Open", price: 0 }, user.email);
  }
  pendingSignup = null;
  startSession(user);
  showToast("Your account is ready. Welcome to Trip.com!");
});

function isOpen(place) {
  if (place.ownerStatus === "Closed") return false;
  if (typeof place.openNow === "boolean") return place.openNow;
  if (!place.open || !place.close) return null;
  if (!place.open || place.open === "All day") return true;
  const now = new Date();
  const current = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = place.open.split(":").map(Number);
  const [ch, cm] = place.close.split(":").map(Number);
  return current >= oh * 60 + om && current < ch * 60 + cm;
}
function formatTime(value) {
  if (!value) return "Check venue";
  if (value === "All day") return "Open all day";
  const [h, m] = value.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: "numeric", minute: m ? "2-digit" : undefined });
}
function placePrice(place) {
  if (place.price === null || place.price === undefined) return "Check venue";
  return place.price === 0 ? "Free" : `$${Number(place.price).toFixed(0)}`;
}
function filteredPlaces() {
  return allPlaces().filter((place) => {
    if (place.price !== null && place.price !== undefined && Number(place.price) > activeFilters.maxPrice) return false;
    if (activeFilters.people !== "any" && place.maxPeople !== null && place.maxPeople !== undefined && place.maxPeople < Number(activeFilters.people)) return false;
    if (activeFilters.group !== "any" && place.group && place.group !== activeFilters.group) return false;
    if (activeFilters.type !== "any" && !String(place.category || "").toLowerCase().includes(activeFilters.type)) return false;
    return true;
  });
}
function renderPlaceCard(place) {
  const favorite = userFavorites().includes(place.id);
  const open = isOpen(place);
  const statusText = open === null ? "Hours unavailable" : open ? "Open now" : "Closed now";
  const hoursText = open === null ? "Confirm with venue" : open ? (place.close === "All day" ? "Open all day" : `Until ${formatTime(place.close)}`) : `Opens ${formatTime(place.open)}`;
  return `<article class="place-card">
    <div class="place-image-wrap">
      <img class="place-image" src="${escapeHtml(place.image)}" alt="${escapeHtml(place.name)}" loading="lazy" />
      <span class="image-tag">${escapeHtml(place.category || "Local favorite")}</span>
      <button class="favorite-button ${favorite ? "is-favorite" : ""}" data-favorite="${escapeHtml(place.id)}" aria-label="${favorite ? "Remove from" : "Add to"} favorites">${favorite ? "♥" : "♡"}</button>
    </div>
    <div class="place-body">
      <div class="place-title-line"><h3>${escapeHtml(place.name)}</h3><span class="rating"><span class="star">★</span>${Number(place.rating || 0).toFixed(1)}</span></div>
      <p class="place-location">${escapeHtml(place.address || "Nearby")}</p>
      <div class="place-meta"><span class="${open === null ? "" : open ? "status-open" : "status-closed"}">● ${statusText}</span><span>◷ ${hoursText}</span><span>♧ ${Number(place.reviews || 0).toLocaleString()}</span></div>
      <div class="place-card-footer"><span class="ticket-price"><strong>${placePrice(place)}</strong> / person</span><button class="details-link" data-place="${escapeHtml(place.id)}">Explore place <span>→</span></button></div>
    </div>
  </article>`;
}
function renderHome() {
  const visits = userVisits();
  const content = `<div class="welcome-line">
      <div><span class="eyebrow">A FRESH DAY, A FRESH WAY TO WANDER</span><h1>Happy trip, ${escapeHtml(currentUser?.firstName || "Explorer")} <span aria-hidden="true">✦</span></h1><p>There’s something lovely waiting just around the corner.</p></div>
      <div class="weather-pill"><span>✳</span><span>YOUR ADVENTURE COUNT <strong>${visits.length} places</strong></span></div>
    </div>
    <section class="search-panel">
      <div class="search-heading"><strong>Where shall we begin?</strong><span>Find a little wonder nearby</span></div>
      <form class="search-row" id="locationForm">
        <div class="location-wrap"><span class="location-pin">⌖</span><input class="location-input" id="locationInput" placeholder="Enter a city, neighborhood or address" value="${escapeHtml(readStore("tripcom_location", ""))}" /></div>
        <button class="button-location" type="button" id="useLocation">◎ Use my location</button>
        <button class="button button-dark button-search" type="submit">Find places <span>→</span></button>
      </form>
    </section>
    <div class="section-heading"><div><h2>Little places, big memories</h2><p id="placeSubheading">${googlePlaces ? "Real places from Google Places near your location" : "Hand-picked ideas to get you started · Demo places"}</p></div><span class="result-count" id="resultCount"></span></div>
    <div class="places-grid" id="placesGrid"></div>
    <div id="noPlaces" class="empty-state hidden"><strong>No matches just yet.</strong>Try widening your filters or changing your search.</div>
    <button class="filter-fab" id="filterFab">☷ <span>Filter places</span></button>
    <div class="filter-panel hidden" id="filterPanel"></div>`;
  $("#pageContent").innerHTML = content;
  renderPlaces();
  $("#locationForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const location = $("#locationInput").value.trim();
    if (!location) { showToast("Enter a city or address to search."); return; }
    writeStore("tripcom_location", location);
    showToast(googlePlacesEnabled ? `Showing nearby places for ${location}.` : `Showing sample places for ${location}. Add a Google Maps key for live results.`);
    if (googlePlacesEnabled && window.google?.maps?.Geocoder) {
      new google.maps.Geocoder().geocode({ address: location }, (results, status) => {
        if (status === "OK" && results[0]) searchGooglePlaces(results[0].geometry.location);
        else if (status !== "ZERO_RESULTS") showToast("We couldn't find that location. Try a nearby city or address.");
      });
    } else {
      $$(".place-location").forEach((node) => { if (!node.textContent.includes("·")) node.textContent = location; });
    }
  });
  $("#useLocation").addEventListener("click", useCurrentLocation);
  $("#filterFab").addEventListener("click", toggleFilters);
}
function renderPlaces() {
  if (!$("#placesGrid")) return;
  const places = filteredPlaces();
  $("#placesGrid").innerHTML = places.map(renderPlaceCard).join("");
  $("#resultCount").textContent = `${places.length} ${places.length === 1 ? "place" : "places"}`;
  $("#noPlaces").classList.toggle("hidden", places.length !== 0);
  $$("[data-place]").forEach((button) => button.addEventListener("click", () => openPlace(button.dataset.place)));
  $$("[data-favorite]").forEach((button) => button.addEventListener("click", () => toggleFavorite(button.dataset.favorite)));
}
function toggleFavorite(id) {
  const favorites = userFavorites();
  const next = favorites.includes(id) ? favorites.filter((item) => item !== id) : [...favorites, id];
  writeStore(STORAGE.favorites, next);
  renderPlaces();
}
function toggleFilters() {
  const panel = $("#filterPanel");
  if (!panel) return;
  const opening = panel.classList.contains("hidden");
  panel.classList.toggle("hidden", !opening);
  if (!opening) return;
  panel.innerHTML = `<div class="filter-top"><strong>Make it your kind of day</strong><button class="filter-close" id="closeFilters" aria-label="Close filters">×</button></div>
    <label class="filter-field"><span>How many people?</span><select id="peopleFilter">
      <option value="any" ${activeFilters.people === "any" ? "selected" : ""}>Any group size</option>
      <option value="1" ${activeFilters.people === "1" ? "selected" : ""}>Just me</option>
      <option value="2" ${activeFilters.people === "2" ? "selected" : ""}>2 people</option>
      <option value="3" ${activeFilters.people === "3" ? "selected" : ""}>3 people</option>
      <option value="4" ${activeFilters.people === "4" ? "selected" : ""}>4 people</option>
      <option value="5" ${activeFilters.people === "5" ? "selected" : ""}>5 or more</option></select></label>
    <div class="filter-field"><span>Who’s coming along?</span><div class="filter-checks">
      <label><input type="radio" name="groupFilter" value="any" ${activeFilters.group === "any" ? "checked" : ""} /> Anyone</label><label><input type="radio" name="groupFilter" value="family" ${activeFilters.group === "family" ? "checked" : ""} /> Kids &amp; family</label><label><input type="radio" name="groupFilter" value="couples" ${activeFilters.group === "couples" ? "checked" : ""} /> Couples</label>
    </div></div>
    <label class="filter-field"><span>Place type</span><select id="typeFilter">
      <option value="any" ${activeFilters.type === "any" ? "selected" : ""}>Any kind of place</option>
      <option value="nature" ${activeFilters.type === "nature" ? "selected" : ""}>Nature &amp; gardens</option>
      <option value="history" ${activeFilters.type === "history" ? "selected" : ""}>History &amp; culture</option>
      <option value="art" ${activeFilters.type === "art" ? "selected" : ""}>Art &amp; culture</option>
      <option value="food" ${activeFilters.type === "food" ? "selected" : ""}>Food &amp; local life</option>
      <option value="scenic" ${activeFilters.type === "scenic" ? "selected" : ""}>Scenic viewpoint</option></select></label>
    <label class="filter-field"><span>Ticket price (per person)</span><div class="filter-range-line"><span>Free</span><strong id="priceLabel">$${activeFilters.maxPrice}</strong></div><input id="priceFilter" type="range" min="0" max="100" step="1" value="${activeFilters.maxPrice}" /></label>
    <div class="filter-actions"><button class="button button-light" id="resetFilters">Reset</button><button class="button button-dark" id="applyFilters">Show places</button></div>`;
  $("#closeFilters").addEventListener("click", () => panel.classList.add("hidden"));
  $("#priceFilter").addEventListener("input", (event) => { $("#priceLabel").textContent = `$${event.target.value}`; });
  $("#resetFilters").addEventListener("click", () => {
    activeFilters = { people: "any", group: "any", maxPrice: 100, type: "any" };
    panel.classList.add("hidden"); renderPlaces();
  });
  $("#applyFilters").addEventListener("click", () => {
    activeFilters = {
      people: $("#peopleFilter").value,
      group: $('input[name="groupFilter"]:checked').value,
      maxPrice: Number($("#priceFilter").value),
      type: $("#typeFilter").value,
    };
    panel.classList.add("hidden");
    renderPlaces();
  });
}

function useCurrentLocation() {
  if (!navigator.geolocation) { showToast("Your browser doesn't support location access. Enter a city instead."); return; }
  $("#useLocation").disabled = true;
  $("#useLocation").textContent = "Finding you…";
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const location = { lat: position.coords.latitude, lng: position.coords.longitude };
      writeStore("tripcom_coordinates", location);
      if (googlePlacesEnabled) {
        searchGooglePlaces(new google.maps.LatLng(location.lat, location.lng));
        if (window.google.maps.Geocoder) {
          new google.maps.Geocoder().geocode({ location }, (results, status) => {
            if (status === "OK" && results?.[0] && $("#locationInput")) $("#locationInput").value = results[0].formatted_address;
          });
        }
      } else {
        $("#locationInput").value = `${location.lat.toFixed(3)}, ${location.lng.toFixed(3)}`;
        showToast("Location found. Showing sample places; add a Google Maps key for live nearby results.");
      }
      $("#useLocation").disabled = false;
      $("#useLocation").innerHTML = "◎ Use my location";
    },
    (error) => {
      $("#useLocation").disabled = false;
      $("#useLocation").innerHTML = "◎ Use my location";
      if (error.code === error.PERMISSION_DENIED) showToast("Location permission was denied. You can enter a city or address instead.");
      else if (error.code === error.POSITION_UNAVAILABLE) showToast("Your location is unavailable right now. Try entering a city instead.");
      else showToast("Location request timed out. Please try again.");
    },
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
  );
}
function loadGooglePlacesIfConfigured() {
  const key = readStore(STORAGE.mapsKey, "");
  if (!key || window.google?.maps?.places) {
    if (window.google?.maps?.places) googlePlacesEnabled = true;
    return;
  }
  if ($("#googleMapsScript")) return;
  const script = document.createElement("script");
  script.id = "googleMapsScript";
  script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places&v=weekly`;
  script.async = true;
  script.onload = () => {
    googlePlacesEnabled = true;
    $("#placeSubheading") && ($("#placeSubheading").textContent = "Google Places data · Search a location to see nearby attractions");
  };
  script.onerror = () => showToast("Google Maps couldn't load. Check your API key and enabled APIs in Profile.");
  document.head.appendChild(script);
}
async function searchGooglePlaces(center) {
  if (!window.google?.maps?.places?.Place) { showToast("Google Places isn't ready yet. Please try again."); return; }
  const centerPoint = center instanceof google.maps.LatLng ? center : new google.maps.LatLng(center.lat, center.lng);
  const request = {
    fields: ["id", "displayName", "formattedAddress", "location", "rating", "userRatingCount", "priceLevel", "photos", "regularOpeningHours", "primaryTypeDisplayName", "types"],
    locationRestriction: { center: centerPoint, radius: 25000 },
    includedTypes: ["tourist_attraction", "museum", "park", "art_gallery"],
    maxResultCount: 20,
    rankPreference: google.maps.places.SearchNearbyRankPreference.POPULARITY,
  };
  try {
    const { places } = await google.maps.places.Place.searchNearby(request);
    googlePlaces = places.map((place) => {
      const photo = place.photos?.[0];
      const day = new Date().getDay();
      const today = place.regularOpeningHours?.periods?.find((period) => period.open?.day === day);
      const formatGoogleTime = (time) => time ? `${String(time.hour || 0).padStart(2, "0")}:${String(time.minute || 0).padStart(2, "0")}` : "All day";
      return {
        id: place.id,
        name: place.displayName || "Nearby place",
        category: place.primaryTypeDisplayName?.text || "Local attraction",
        address: place.formattedAddress || "Nearby",
        rating: place.rating || 0,
        reviews: place.userRatingCount || 0,
        price: null,
        open: today ? formatGoogleTime(today.open) : null,
        close: today ? formatGoogleTime(today.close) : null,
        openNow: place.isOpen(),
        busiest: "Check current visitor patterns",
        image: photo ? photo.getURI({ maxWidth: 1000, maxHeight: 700 }) : demoPlaces[0].image,
        description: `${place.displayName || "This local attraction"} is a nearby place to explore. Check Google Maps for current visitor information and directions.`,
        highlights: ["📍 Google Places listing", "⭐ " + (place.rating || "New") + " rating", "🎟 Check with the venue"],
        location: place.location ? { lat: place.location.lat(), lng: place.location.lng() } : center,
        group: "any",
        maxPeople: null,
        google: true,
      };
    });
    renderPlaces();
    $("#placeSubheading").textContent = "Nearby attractions and ratings from Google Places";
    if (!places.length) showToast("No Google Places results found nearby. Try another location.");
  } catch (error) {
    console.error("Google Places search failed.", error);
    showToast("Google Places couldn't find results. Check that Places API (New) is enabled.");
  }
}

function openPlace(id) {
  activePlace = allPlaces().find((place) => place.id === id);
  if (!activePlace) return;
  const place = activePlace;
  const open = isOpen(place);
  const visits = userVisits().filter((visit) => visit.placeId === id);
  $("#placeModal").innerHTML = `<button class="modal-close" id="modalClose" aria-label="Close">×</button>
    <img class="modal-image" src="${escapeHtml(place.image)}" alt="${escapeHtml(place.name)}" />
    <div class="modal-copy">
      <span class="eyebrow">${escapeHtml(place.category || "A place to explore")}</span>
      <div class="modal-title-line"><h2 id="modalTitle">${escapeHtml(place.name)}</h2><span class="rating"><span class="star">★</span>${Number(place.rating || 0).toFixed(1)} <span class="muted">(${Number(place.reviews || 0).toLocaleString()})</span></span></div>
      <p class="place-location">${escapeHtml(place.address || "Nearby")}</p>
      <p class="modal-description">${escapeHtml(place.description || "A lovely local place to explore.")}</p>
      <div class="modal-highlights">${(place.highlights || []).map((highlight) => `<span>${escapeHtml(highlight)}</span>`).join("")}</div>
      <p class="modal-description">Visitors often enjoy visiting ${escapeHtml(place.busiest || "throughout the day")}. ${
        place.google ? "Opening hours and ticket details can change; please confirm directly with the venue." : "Please check with the venue before setting out for the latest hours."
      }</p>
      <div class="modal-footer"><span class="ticket-price"><strong>${placePrice(place)}</strong> / person<br /><small>${open === null ? "Hours unavailable · Confirm with venue" : `${open ? "Open now" : "Closed now"} · ${open ? `Closes ${formatTime(place.close)}` : `Opens ${formatTime(place.open)}`}`}</small></span>
        ${visits.length ? `<button class="button button-light" id="reviewVisit">✎ Leave a review</button>` : ""}
        <button class="button button-dark" id="visitNow">Visit now <span>↗</span></button>
      </div>
    </div>`;
  $("#modalBackdrop").classList.remove("hidden");
  $("#modalClose").addEventListener("click", closeModal);
  $("#visitNow").addEventListener("click", () => navigateToPlace(place));
  $("#reviewVisit")?.addEventListener("click", () => openReview(place));
}
function closeModal() { $("#modalBackdrop").classList.add("hidden"); activePlace = null; }
$("#modalBackdrop").addEventListener("click", (event) => { if (event.target === $("#modalBackdrop")) closeModal(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });
function mapsUrl(place) {
  if (place.location?.lat != null && place.location?.lng != null) {
    const url = new URL("https://www.google.com/maps/dir/");
    url.searchParams.set("api", "1");
    url.searchParams.set("destination", `${place.location.lat},${place.location.lng}`);
    if (place.google) url.searchParams.set("destination_place_id", place.id);
    return url.toString();
  }
  const searchLocation = readStore("tripcom_location", "");
  const locationContext = /^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(searchLocation) ? "" : searchLocation;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([place.name, place.address, locationContext].filter(Boolean).join(" "))}`;
}
function navigateToPlace(place) {
  window.open(mapsUrl(place), "_blank", "noopener,noreferrer");
  closeModal();
  showToast("Google Maps is opening. When you’re back, tell us how your visit went.");
  localStorage.setItem("tripcom_pending_visit", JSON.stringify({ placeId: place.id, email: currentUser.email }));
  renderPage(currentPage);
}
function checkPendingReview() {
  const pending = readStore("tripcom_pending_visit", null);
  if (!pending || pending.email !== currentUser?.email || reviewPromptScheduled) return;
  const place = allPlaces().find((item) => item.id === pending.placeId);
  if (!place) return;
  reviewPromptScheduled = true;
  setTimeout(() => {
    if (document.visibilityState === "visible" && $("#appShell") && !$("#appShell").classList.contains("hidden")) {
      localStorage.removeItem("tripcom_pending_visit");
      openArrivalConfirmation(place);
    }
    reviewPromptScheduled = false;
  }, 900);
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkPendingReview(); });
window.addEventListener("focus", checkPendingReview);

function openArrivalConfirmation(place) {
  $("#placeModal").innerHTML = `<button class="modal-close" id="modalClose" aria-label="Close">×</button>
    <div class="modal-copy">
      <span class="eyebrow">BACK FROM YOUR ADVENTURE?</span>
      <h2 id="modalTitle">Did you make it to ${escapeHtml(place.name)}?</h2>
      <p class="muted">Your visit count and review only update when you confirm you went.</p>
      <div class="modal-footer"><button class="button button-light" id="notVisited">Not yet</button><button class="button button-dark" id="confirmVisited">Yes, I visited <span>→</span></button></div>
    </div>`;
  $("#modalBackdrop").classList.remove("hidden");
  $("#modalClose").addEventListener("click", closeModal);
  $("#notVisited").addEventListener("click", () => {
    closeModal();
    showToast("No worries. Your visit hasn’t been added.");
  });
  $("#confirmVisited").addEventListener("click", () => {
    const visits = getVisits();
    const alreadyVisited = visits.some((visit) => visit.placeId === place.id && visit.email === currentUser.email);
    if (!alreadyVisited) {
      visits.push({ placeId: place.id, placeName: place.name, email: currentUser.email, visitedAt: new Date().toISOString(), reviewed: false });
      writeStore(STORAGE.visits, visits);
    }
    openReview(place);
  });
}

function openReview(place) {
  selectedReviewRating = 0;
  $("#placeModal").innerHTML = `<button class="modal-close" id="modalClose" aria-label="Close">×</button>
    <div class="modal-copy">
      <span class="eyebrow">A LITTLE NOTE FOR FELLOW EXPLORERS</span>
      <h2 id="modalTitle">How was ${escapeHtml(place.name)}?</h2>
      <p class="muted">Your review helps someone else find a place they’ll love.</p>
      <div class="review-stars" id="reviewStars" aria-label="Choose a rating">${[1, 2, 3, 4, 5].map((rating) => `<button type="button" data-rating="${rating}" aria-label="${rating} stars">★</button>`).join("")}</div>
      <textarea class="review-text" id="reviewText" placeholder="What should other visitors know? (optional)"></textarea>
      <div class="modal-footer"><span class="muted">Only share what you’re comfortable sharing.</span><button class="button button-dark" id="submitReview">Share review <span>→</span></button></div>
    </div>`;
  $("#modalBackdrop").classList.remove("hidden");
  $("#modalClose").addEventListener("click", closeModal);
  $$("#reviewStars button").forEach((button) => button.addEventListener("click", () => {
    selectedReviewRating = Number(button.dataset.rating);
    $$("#reviewStars button").forEach((star) => star.classList.toggle("selected", Number(star.dataset.rating) <= selectedReviewRating));
  }));
  $("#submitReview").addEventListener("click", () => {
    if (!selectedReviewRating) { showToast("Choose a star rating before sharing."); return; }
    const reviews = getReviews();
    reviews.push({ placeId: place.id, placeName: place.name, email: currentUser.email, rating: selectedReviewRating, text: $("#reviewText").value.trim(), createdAt: new Date().toISOString() });
    writeStore(STORAGE.reviews, reviews);
    const visits = getVisits().map((visit) => visit.placeId === place.id && visit.email === currentUser.email ? { ...visit, reviewed: true } : visit);
    writeStore(STORAGE.visits, visits);
    closeModal();
    showToast("Thanks for sharing your visit!");
    renderPage(currentPage);
  });
}

function renderPage(page) {
  currentPage = page;
  $$(".nav-link[data-page]").forEach((link) => link.classList.toggle("active", link.dataset.page === page));
  if (currentUser?.role === "owner") {
    $("#streakNav").classList.add("hidden");
    $("#visitedNav").classList.add("hidden");
  } else {
    $("#streakNav").classList.remove("hidden");
    $("#visitedNav").classList.remove("hidden");
  }
  if (currentUser?.role === "owner" && page === "home") renderOwnerHome();
  else if (page === "home") renderHome();
  else if (page === "streaks") renderStreaks();
  else if (page === "visited") renderVisited();
  else renderProfile();
}
function renderStreaks() {
  const visits = userVisits().sort((a, b) => new Date(a.visitedAt) - new Date(b.visitedAt));
  const days = new Set(visits.map((visit) => new Date(visit.visitedAt).toDateString())).size;
  const score = Math.min(visits.length, 7);
  $("#pageContent").innerHTML = `<div class="welcome-line"><div><span class="eyebrow">YOUR LITTLE WINS</span><h1>Every outing counts.</h1><p>Keep following your curiosity. The memories add up.</p></div></div>
    <div class="owner-stats"><div class="stat-card"><span>Places visited</span><strong>${visits.length}</strong></div><div class="stat-card"><span>Days out exploring</span><strong>${days}</strong></div><div class="stat-card"><span>Places in your streak</span><strong>${visits.length ? `${Math.min(visits.length, 7)} ✳` : "0 ✳"}</strong></div></div>
    <section class="content-card"><h2>Your discovery streak</h2><p>Visit a new place to keep your discovery streak growing.</p><div class="progress-track"><div class="progress-fill" style="width:${Math.max(8, score / 7 * 100)}%"></div></div>
      <div class="list-row"><span><strong>${visits.length ? `${visits.length} place${visits.length === 1 ? "" : "s"} discovered` : "Your first adventure is waiting"}</strong><small>${visits.length ? "Every new place makes a story." : "Explore a nearby recommendation and it’ll show up here."}</small></span><span class="row-rating">✦ ${score}/7</span></div></section>`;
}
function renderVisited() {
  const visits = userVisits().sort((a, b) => new Date(b.visitedAt) - new Date(a.visitedAt));
  const reviews = getReviews().filter((review) => review.email === currentUser.email);
  $("#pageContent").innerHTML = `<div class="welcome-line"><div><span class="eyebrow">YOUR OWN LITTLE TRAVEL JOURNAL</span><h1>Places you’ve found.</h1><p>Good days, kept close.</p></div></div>
    <section class="content-card"><h2>${visits.length} ${visits.length === 1 ? "place" : "places"} visited</h2><p>Your visited places and notes live here.</p>
      ${visits.length ? visits.map((visit) => {
        const review = reviews.find((item) => item.placeId === visit.placeId);
        return `<div class="list-row"><span><strong>${escapeHtml(visit.placeName)}</strong><small>${new Date(visit.visitedAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}${review ? ` · ${"★".repeat(review.rating)}` : ""}</small></span><button class="details-link" data-review="${escapeHtml(visit.placeId)}">${review ? "View review" : "Leave a review"} →</button></div>`;
      }).join("") : `<div class="empty-state"><strong>Nothing in your journal yet.</strong>Your first visit will appear here.</div>`}</section>`;
  $$("[data-review]").forEach((button) => button.addEventListener("click", () => {
    const place = allPlaces().find((item) => item.id === button.dataset.review);
    if (place) openReview(place);
    else showToast("This place is no longer available in the current list.");
  }));
}
function renderProfile() {
  const isOwner = currentUser?.role === "owner";
  const owner = getOwner();
  const user = currentUser || {};
  $("#pageContent").innerHTML = `<div class="welcome-line"><div><span class="eyebrow">A FEW DETAILS ABOUT YOU</span><h1>Your profile.</h1><p>Keep your account details up to date.</p></div></div>
    <div class="profile-layout"><div class="profile-summary"><div class="profile-large-avatar">${escapeHtml((user.firstName || "G").slice(0, 1).toUpperCase())}</div><strong>${escapeHtml(`${user.firstName || "Explorer"} ${user.lastName || ""}`.trim())}</strong><small>${isOwner ? "Local place owner" : "Curious explorer"}</small></div>
    <section class="content-card"><h2>Personal details</h2><div class="profile-fields">
      <label>First name<input id="profileFirst" value="${escapeHtml(user.firstName || "")}" /></label><label>Last name<input id="profileLast" value="${escapeHtml(user.lastName || "")}" /></label>
      <label>Mobile number<input id="profileMobile" value="${escapeHtml(user.mobile || "")}" /></label><label>Email address<input value="${escapeHtml(user.email || "")}" disabled /></label>
      ${isOwner ? `<label class="wide">Business / place name<input id="profilePlaceName" value="${escapeHtml(owner.name || user.placeName || "")}" /></label><label class="wide">Place location<input id="profilePlaceLocation" value="${escapeHtml(owner.location || user.placeLocation || "")}" /></label>` : ""}
    </div><div class="profile-actions"><button class="button button-dark" id="saveProfile">Save changes</button>${isOwner ? `<button class="button button-light" id="mapsKeyButton">Configure Google Maps</button>` : ""}</div>
    ${isOwner ? `<div class="notice-box" style="margin-top:16px">This demo keeps account data in this browser. Add your Google Maps JavaScript API key here to show live Google Places results. Never use an unrestricted production key.</div>` : `<div class="notice-box" style="margin-top:16px">Your personal information is stored locally in this browser for this demo. Connect a secure authentication service before collecting real customer data.</div>`}
    </section></div>`;
  $("#saveProfile").addEventListener("click", () => {
    const updated = { ...currentUser, firstName: $("#profileFirst").value.trim(), lastName: $("#profileLast").value.trim(), mobile: $("#profileMobile").value.trim() };
    if (isOwner) {
      updated.placeName = $("#profilePlaceName").value.trim();
      updated.placeLocation = $("#profilePlaceLocation").value.trim();
      saveOwner({ ...getOwner(updated.email), name: updated.placeName, location: updated.placeLocation }, updated.email);
    }
    const users = readStore(STORAGE.users, []);
    const index = users.findIndex((item) => item.email === updated.email);
    if (index >= 0) { users[index] = updated; writeStore(STORAGE.users, users); }
    currentUser = updated;
    setIdentity();
    showToast("Your profile has been updated.");
    renderProfile();
  });
  $("#mapsKeyButton")?.addEventListener("click", configureMapsKey);
}
function configureMapsKey() {
  const current = readStore(STORAGE.mapsKey, "");
  const value = window.prompt("Enter your Google Maps JavaScript API key (enable Maps JavaScript API and Places API (New)). Use a restricted key.", current);
  if (value === null) return;
  const key = value.trim();
  if (!key) { localStorage.removeItem(STORAGE.mapsKey); googlePlaces = null; showToast("Google Maps key removed."); return; }
  writeStore(STORAGE.mapsKey, key);
  showToast("Google Maps key saved. Reload Trip.com to load live Google Places.");
}

function renderOwnerHome() {
  const owner = getOwner();
  const visits = getVisits().filter((visit) => visit.placeId === `owner:${currentUser.email}`).length;
  const open = owner.status !== "Closed";
  $("#pageContent").innerHTML = `<div class="welcome-line"><div><span class="eyebrow">YOUR PLACE, A LITTLE MORE VISIBLE</span><h1>Welcome, ${escapeHtml(currentUser?.firstName || "place maker")}.</h1><p>Keep your listing fresh for the next person looking for somewhere special.</p></div><span class="owner-place-status ${open ? "" : "closed"}">● ${open ? "Open for visitors" : "Currently closed"}</span></div>
    <div class="owner-stats"><div class="stat-card"><span>People who visited</span><strong>${visits}</strong></div><div class="stat-card"><span>Listing status</span><strong>${open ? "Open" : "Closed"}</strong></div><div class="stat-card"><span>Your place</span><strong style="font-size:19px">${escapeHtml(owner.name || currentUser?.placeName || "Your place")}</strong></div></div>
    <section class="owner-form-card"><h2>Keep your place details current</h2><p>Visitors use these hours and details to plan a happy trip. Make sure they’re up to date.</p>
      <form class="owner-form" id="ownerForm">
        <label class="wide">Place or business name<input name="name" value="${escapeHtml(owner.name || currentUser?.placeName || "")}" required /></label>
        <label class="wide">Location<input name="location" value="${escapeHtml(owner.location || currentUser?.placeLocation || "")}" placeholder="Street address, city or neighborhood" required /></label>
        <label>Opening time<input name="open" type="time" value="${escapeHtml(owner.open || "09:00")}" required /></label>
        <label>Closing time<input name="close" type="time" value="${escapeHtml(owner.close || "18:00")}" required /></label>
        <label>Visitor status<select name="status"><option ${open ? "selected" : ""}>Open</option><option ${!open ? "selected" : ""}>Closed</option></select></label>
        <label>Ticket price per person<input name="price" type="number" min="0" step="0.5" value="${escapeHtml(owner.price || "0")}" /></label>
        <button class="button button-dark" type="submit">Save place details <span>→</span></button>
      </form>
    </section>`;
  $("#ownerForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const updated = { ...owner, name: String(form.get("name")).trim(), location: String(form.get("location")).trim(), open: form.get("open"), close: form.get("close"), status: form.get("status"), price: Number(form.get("price")) };
    saveOwner(updated, currentUser.email);
    const users = readStore(STORAGE.users, []);
    const index = users.findIndex((item) => item.email === currentUser.email);
    if (index >= 0) { users[index] = { ...users[index], placeName: updated.name, placeLocation: updated.location }; writeStore(STORAGE.users, users); currentUser = users[index]; }
    showToast("Your place details have been saved.");
    renderOwnerHome();
  });
}

$("#sideNav").addEventListener("click", (event) => {
  const link = event.target.closest("[data-page]");
  if (link) {
    renderPage(link.dataset.page);
    $(".sidebar").classList.remove("mobile-open");
  }
});
$("#mobileMenu").addEventListener("click", () => $(".sidebar").classList.toggle("mobile-open"));
$("#profileChip").addEventListener("click", () => renderPage("profile"));
$("#signOut").addEventListener("click", () => {
  localStorage.removeItem(STORAGE.session);
  currentUser = null;
  $("#appShell").classList.add("hidden");
  $("#authScreen").classList.remove("hidden");
  $("#segmentView").classList.remove("hidden");
  $("#accountView").classList.add("hidden");
  $("#loginForm").reset();
  $("#signupForm").reset();
  $("#verifyForm").reset();
});

resumeSession();
