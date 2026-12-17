const $ = (id) => document.getElementById(id);
$("year").textContent = new Date().getFullYear();

// Weather is called through a Netlify Function so the API key stays server-side.
async function loadWeather() {
  $("weather-note").textContent = "Loading weather…";
  try {
    const response = await fetch("/.netlify/functions/weather");
    if (!response.ok) throw new Error("Weather service is not configured or unavailable.");
    const data = await response.json();
    $("weather-temp").textContent = `${Math.round(data.main.temp)}°`;
    $("weather-desc").textContent = data.weather?.[0]?.description || "Current conditions";
    $("feels-like").textContent = `${Math.round(data.main.feels_like)}°C`;
    $("humidity").textContent = `${data.main.humidity}%`;
    $("wind").textContent = `${data.wind.speed} m/s`;
    const icon = data.weather?.[0]?.main?.toLowerCase() || "";
    $("weather-symbol").textContent = icon.includes("rain") ? "☂" : icon.includes("clear") ? "☀" : "☁";
    $("weather-note").textContent = "Live weather · Guimba, Nueva Ecija";
  } catch (error) {
    $("weather-note").textContent = "Set OPENWEATHER_API_KEY in Netlify to enable live weather.";
    $("weather-desc").textContent = "Weather data unavailable";
  }
}
$("refresh-weather").addEventListener("click", loadWeather);
loadWeather();

// Countries API: display country information.
async function loadCountry(random = false) {
  try {
    const url = random
      ? "https://countries.dev/random"
      : "https://countries.dev/alpha/PH";

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Country lookup failed");
    }

    const country = await response.json();

    const countryName =
      typeof country.name === "string"
        ? country.name
        : country.name?.common || "Unknown";

    const flagUrl =
      country.flags?.png ||
      country.flags?.svg ||
      "";

    $("country-flag").src = flagUrl;
    $("country-flag").alt = `${countryName} flag`;

    $("country-name").textContent = countryName;

    $("country-capital").textContent =
      `Capital: ${country.capital || "Not listed"}`;

    $("country-pop").textContent =
      Number(country.population || 0).toLocaleString();

    $("country-region").textContent =
      country.region || "—";

  } catch (error) {
    console.error("Country API error:", error);

    $("country-name").textContent = "Could not load country";
    $("country-capital").textContent = "Please try again.";
    $("country-pop").textContent = "Unavailable";
    $("country-region").textContent = "Unavailable";
  }
}

$("random-country").addEventListener("click", () => {
  loadCountry(true);
});

loadCountry();

// GitHub public profile API.
async function loadGithub() {
  try {
    const response = await fetch("https://api.github.com/users/sikretong-pintuan");
    if (!response.ok) throw new Error("GitHub profile unavailable");
    const user = await response.json();
    $("github-name").textContent = user.name || user.login;
    $("github-handle").textContent = `@${user.login}`;
    $("repo-count").textContent = user.public_repos;
    $("follower-count").textContent = user.followers;
    $("github-avatar").innerHTML = `<img src="${user.avatar_url}" alt="GitHub profile avatar">`;
  } catch {
    $("github-name").textContent = "sikretong-pintuan";
    $("github-handle").textContent = "GitHub profile unavailable";
  }
}
loadGithub();

// Free Dictionary API.
$("dictionary-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const word = $("dictionary-input").value.trim();
  if (!word) return;
  $("defined-word").textContent = "Searching…";
  $("definition-result").textContent = "";
  $("phonetic").textContent = "";
  try {
    const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
    if (!response.ok) throw new Error("Word not found");
    const data = await response.json();
    const entry = data[0];
    const meaning = entry.meanings?.[0]?.definitions?.[0]?.definition || "No definition available.";
    $("defined-word").textContent = entry.word;
    $("definition-result").textContent = meaning;
    $("phonetic").textContent = entry.phonetic || "";
  } catch {
    $("defined-word").textContent = "Word not found";
    $("definition-result").textContent = "Check the spelling or try another English word.";
  }
});

// JokeAPI.
async function loadJoke() {
  $("joke-text").textContent = "Finding a joke…";
  try {
    const response = await fetch("https://v2.jokeapi.dev/joke/Any?type=single");
    const data = await response.json();
    if (data.error) throw new Error("Joke unavailable");
    $("joke-text").textContent = data.joke;
  } catch {
    $("joke-text").textContent = "Couldn't load a joke right now. Try again in a moment.";
  }
}
$("new-joke").addEventListener("click", loadJoke);
loadJoke();

// Gemini chatbot: key is stored in Netlify environment variables, never in this file.
const chatHistory = [];
function addChatMessage(text, who) {
  const bubble = document.createElement("div");
  bubble.className = `chat-message ${who === "user" ? "user-message" : "bot-message"}`;
  bubble.textContent = text;
  $("chat-window").appendChild(bubble);
  $("chat-window").scrollTop = $("chat-window").scrollHeight;
}
$("chat-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = $("chat-input");
  const message = input.value.trim();
  if (!message) return;
  input.value = "";
  addChatMessage(message, "user");
  chatHistory.push({ role: "user", text: message });
  $("chat-status").textContent = "Thinking…";
  try {
    const response = await fetch("/.netlify/functions/chatbot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history: chatHistory.slice(-8, -1) })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "AI service unavailable.");
    addChatMessage(data.reply, "bot");
    chatHistory.push({ role: "model", text: data.reply });
    $("chat-status").textContent = "Powered by Gemini · Do not share private information.";
  } catch (error) {
    addChatMessage(error.message || "The assistant is not configured yet.", "bot");
    $("chat-status").textContent = "Configure GEMINI_API_KEY in Netlify to enable the AI assistant.";
  }
});
// Interactive Map - Tampac II & III, Guimba
const mapElement = document.getElementById("portfolio-map");

if (mapElement && typeof L !== "undefined") {
const map = L.map("portfolio-map").setView(
[15.61499, 120.78855],
15
);

// Dark map tiles
L.tileLayer(
  "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19
  }
).addTo(map);

// Purple location marker
L.circleMarker([15.61499, 120.78855], {
radius: 9,
color: "#c4b5fd",
fillColor: "#a78bfa",
fillOpacity: 1,
weight: 3
})
.addTo(map)
.bindPopup("<b>Tampac II & III</b><br>Guimba, Nueva Ecija");

// Fix map sizing
setTimeout(() => map.invalidateSize(), 300);
}
