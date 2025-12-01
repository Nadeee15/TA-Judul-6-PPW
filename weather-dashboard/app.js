const API_KEY = "502356a81ec056b1d543a2ae2042b8e1"; 
const WEATHER_BASE_URL = "https://api.openweathermap.org/data/2.5";
const GEO_URL = "https://api.openweathermap.org/geo/1.0/direct";

let currentCity = null;       
let currentUnit = "metric";   
let autoUpdateTimer = null;    
let activityLog = [];         

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const refreshBtn = document.getElementById("refreshBtn");
const suggestionsList = document.getElementById("suggestions");

const currentWeatherDiv = document.getElementById("currentWeather");
const forecastMainDiv = document.getElementById("forecastMain");
const locationInfo = document.getElementById("locationInfo");
const lastUpdate = document.getElementById("lastUpdate");
const currentLocationName = document.getElementById("currentLocationName");

const favoritesList = document.getElementById("favoritesList");
const favoritesEmpty = document.getElementById("favoritesEmpty");

const globalLoading = document.getElementById("globalLoading");
const currentLoading = document.getElementById("currentLoading");
const forecastLoading = document.getElementById("forecastLoading");

const unitCBtn = document.getElementById("unitC");
const unitFBtn = document.getElementById("unitF");
const themeToggle = document.getElementById("themeToggle");

const greetingText = document.getElementById("greetingText");
const activityLogDiv = document.getElementById("activityLog");

function updateGreeting() {
  const hour = new Date().getHours();
  let greeting = "Selamat Pagi";
  
  if (hour >= 12 && hour < 17) {
    greeting = "Selamat Siang";
  } else if (hour >= 17 || hour < 5) {
    greeting = "Selamat Malam";
  }

  if (greetingText) {
    greetingText.textContent = greeting;
  }
}

function addActivityLog(message) {
  const now = new Date();
  const time = now.toLocaleTimeString('id-ID', { 
    timeZone: 'Asia/Jakarta',
    hour: '2-digit', 
    minute: '2-digit',
    hour12: false
  });
  
  activityLog.unshift({ message, time });
  
  if (activityLog.length > 5) {
    activityLog = activityLog.slice(0, 5);
  }
  
  renderActivityLog();
}

function renderActivityLog() {
  if (activityLog.length === 0) {
    activityLogDiv.innerHTML = `
      <div class="empty-state-small">
        <small>Belum ada aktivitas</small>
      </div>
    `;
    return;
  }
  
  activityLogDiv.innerHTML = activityLog.map(log => `
    <div class="activity-item">
      ${log.message}
      <span class="activity-time">${log.time}</span>
    </div>
  `).join('');
}

function showGlobalLoading(show) {
  globalLoading.classList.toggle("hidden", !show);
}

function showSectionLoading(section, show) {
  section.classList.toggle("hidden", !show);
}

function formatTemperature(temp) {
  const unit = currentUnit === "metric" ? "°C" : "°F";
  return `${Math.round(temp)}${unit}`;
}

function formatTimestamp(dt, timezoneOffsetSeconds) {
  const localMillis = dt * 1000; 
  const d = new Date(localMillis);
  
  const options = {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  };
  
  return d.toLocaleString('id-ID', options);
}

async function searchCity(query) {
  if (!query) return [];
  const limit = 5;

  const url = `${GEO_URL}?q=${encodeURIComponent(query)}&limit=${limit}&appid=${API_KEY}`;
  const res = await fetch(url);

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }

  const data = await res.json();
  return data;
}

let suggestionTimeout = null;

cityInput.addEventListener("input", () => {
  const query = cityInput.value.trim();
  clearTimeout(suggestionTimeout);

  if (!query) {
    suggestionsList.innerHTML = "";
    suggestionsList.classList.add("hidden");
    return;
  }

  suggestionTimeout = setTimeout(async () => {
    try {
      const cities = await searchCity(query);
      renderSuggestions(cities);
    } catch (err) {
      console.error("Error auto-complete:", err);
    }
  }, 400);
});

function renderSuggestions(cities) {
  suggestionsList.innerHTML = "";

  if (!cities || cities.length === 0) {
    suggestionsList.classList.add("hidden");
    return;
  }

  suggestionsList.classList.remove("hidden");

  cities.forEach((city) => {
    const li = document.createElement("li");
    const name = `${city.name}, ${city.country}${city.state ? " - " + city.state : ""}`;
    li.textContent = name;

    li.addEventListener("click", () => {
      cityInput.value = name;
      suggestionsList.innerHTML = "";
      suggestionsList.classList.add("hidden");

      currentCity = {
        name: name,
        lat: city.lat,
        lon: city.lon,
      };
      fetchAllWeather();
    });

    suggestionsList.appendChild(li);
  });
}

async function fetchCurrentWeather(cityObj) {
  const url = `${WEATHER_BASE_URL}/weather?lat=${cityObj.lat}&lon=${cityObj.lon}&units=${currentUnit}&appid=${API_KEY}&lang=id`;
  const res = await fetch(url);

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gagal mengambil cuaca saat ini (HTTP ${res.status})`);
  }

  const data = await res.json();
  return data;
}

async function fetchForecast(cityObj) {
  const url = `${WEATHER_BASE_URL}/forecast?lat=${cityObj.lat}&lon=${cityObj.lon}&units=${currentUnit}&appid=${API_KEY}&lang=id`;
  const res = await fetch(url);

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gagal mengambil forecast (HTTP ${res.status})`);
  }

  const data = await res.json();
  return data;
}

async function fetchAllWeather() {
  if (!currentCity) return;

  try {
    showGlobalLoading(true);
    showSectionLoading(currentLoading, true);
    showSectionLoading(forecastLoading, true);

    const [currentData, forecastData] = await Promise.all([
      fetchCurrentWeather(currentCity),
      fetchForecast(currentCity),
    ]);

    renderCurrentWeather(currentData);
    renderForecast(forecastData);

    locationInfo.textContent = currentCity.name;
    currentLocationName.textContent = `📍 ${currentCity.name}`;
    
    const now = new Date();
    const updateTime = now.toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    lastUpdate.textContent = updateTime;
    
    addActivityLog(`Memuat cuaca untuk ${currentCity.name}`);
  } catch (err) {
    console.error("Error fetchAllWeather:", err);
    currentWeatherDiv.innerHTML = `<div class="empty-state"><p style="color:#ef5350">Error: ${err.message}</p></div>`;
    forecastMainDiv.innerHTML = `<div class="empty-state"><p style="color:#ef5350">Error: ${err.message}</p></div>`;
    addActivityLog(`Error: ${err.message}`);
  } finally {
    showGlobalLoading(false);
    showSectionLoading(currentLoading, false);
    showSectionLoading(forecastLoading, false);
  }
}

function renderCurrentWeather(data) {
  const icon = data.weather[0].icon;
  const description = data.weather[0].description;
  const temp = data.main.temp;
  const feels = data.main.feels_like;
  const humidity = data.main.humidity;
  const wind = data.wind.speed;
  const pressure = data.main.pressure;
  const timezoneOffset = data.timezone;
  const dt = data.dt;

  const timeStr = formatTimestamp(dt, timezoneOffset);
  const windUnit = currentUnit === "metric" ? "m/s" : "mph";

  currentWeatherDiv.innerHTML = `
    <div class="current-weather-header">
      <div>
        <div class="weather-location">${currentCity.name}</div>
        <div class="weather-date">${timeStr}</div>
      </div>
      <button class="add-favorite-btn" onclick="window.addToFavorites()" title="Tambah ke favorit">⭐ Simpan</button>
    </div>
    
    <div class="current-weather-main">
      <div class="temp-container">
        <div class="current-temp">${formatTemperature(temp)}</div>
        <div class="current-condition">${description}</div>
      </div>
      <img src="https://openweathermap.org/img/wn/${icon}@4x.png" alt="${description}" />
    </div>
    
    <div class="current-details">
      <div class="detail-box">
        <div class="detail-icon">💧</div>
        <div class="detail-info">
          <div class="detail-label">Kelembaban</div>
          <div class="detail-value">${humidity}%</div>
        </div>
      </div>
      
      <div class="detail-box">
        <div class="detail-icon">💨</div>
        <div class="detail-info">
          <div class="detail-label">Kec. Angin</div>
          <div class="detail-value">${wind} ${windUnit}</div>
        </div>
      </div>
      
      <div class="detail-box">
        <div class="detail-icon">🌡️</div>
        <div class="detail-info">
          <div class="detail-label">Tekanan</div>
          <div class="detail-value">${pressure} hPa</div>
        </div>
      </div>
      
      <div class="detail-box">
        <div class="detail-icon">🤚</div>
        <div class="detail-info">
          <div class="detail-label">Terasa Seperti</div>
          <div class="detail-value">${formatTemperature(feels)}</div>
        </div>
      </div>
    </div>
  `;
  
  window.addToFavorites = addCurrentToFavorites;
}

function renderForecast(data) {
  const timezoneOffset = data.city.timezone; 
  const byDay = {};

  data.list.forEach((item) => {
    const localMillis = (item.dt + timezoneOffset) * 1000;
    const d = new Date(localMillis);

    const dayKey = d.toISOString().slice(0, 10);
    const hour = d.getUTCHours();

    if (!byDay[dayKey]) {
      byDay[dayKey] = {
        hour,
        dt: item.dt,
        tempMin: item.main.temp_min,
        tempMax: item.main.temp_max,
        description: item.weather[0].description,
        icon: item.weather[0].icon,
      };
    } else {
      byDay[dayKey].tempMin = Math.min(byDay[dayKey].tempMin, item.main.temp_min);
      byDay[dayKey].tempMax = Math.max(byDay[dayKey].tempMax, item.main.temp_max);

      if (Math.abs(hour - 12) < Math.abs(byDay[dayKey].hour - 12)) {
        byDay[dayKey].hour = hour;
        byDay[dayKey].dt = item.dt;
        byDay[dayKey].description = item.weather[0].description;
        byDay[dayKey].icon = item.weather[0].icon;
      }
    }
  });

  const days = Object.keys(byDay).slice(0, 5); 
  forecastMainDiv.innerHTML = "";

  days.forEach((dayKey) => {
    const entry = byDay[dayKey];
    const localMillis = (entry.dt + timezoneOffset) * 1000;
    const d = new Date(localMillis);

    const dayName = d.toLocaleDateString("id-ID", { weekday: "short" }); 
    const dateStr = d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });

    const div = document.createElement("div");
    div.className = "forecast-day-card";
    div.innerHTML = `
      <div class="forecast-day-name">${dayName}</div>
      <div class="forecast-day-date">${dateStr}</div>
      <img src="https://openweathermap.org/img/wn/${entry.icon}@2x.png" alt="${entry.description}" />
      <div class="forecast-day-condition">${entry.description}</div>
      <div class="forecast-day-temps">
        <span class="forecast-temp-max">${formatTemperature(entry.tempMax)}</span>
        <span class="forecast-temp-min">${formatTemperature(entry.tempMin)}</span>
      </div>
    `;

    forecastMainDiv.appendChild(div);
  });
}

const FAVORITES_KEY = "weather_favorites";
const UNIT_KEY = "weather_unit";
const THEME_KEY = "weather_theme";

let favoritesWeatherData = {};

function loadFavorites() {
  const raw = localStorage.getItem(FAVORITES_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveFavorites(favs) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
}

async function fetchFavoriteWeather(city) {
  try {
    const url = `${WEATHER_BASE_URL}/weather?lat=${city.lat}&lon=${city.lon}&units=${currentUnit}&appid=${API_KEY}&lang=id`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      temp: Math.round(data.main.temp),
      icon: data.weather[0].icon
    };
  } catch (err) {
    console.error(`Error fetching weather for ${city.name}:`, err);
    return null;
  }
}

function getWeatherEmoji(icon) {
  const emojiMap = {
    '01d': '☀️', '01n': '🌙',
    '02d': '⛅', '02n': '☁️',
    '03d': '☁️', '03n': '☁️',
    '04d': '☁️', '04n': '☁️',
    '09d': '🌧️', '09n': '🌧️',
    '10d': '🌦️', '10n': '🌧️',
    '11d': '⛈️', '11n': '⛈️',
    '13d': '❄️', '13n': '❄️',
    '50d': '🌫️', '50n': '🌫️'
  };
  return emojiMap[icon] || '☁️';
}

async function renderFavorites() {
  const favorites = loadFavorites();
  favoritesList.innerHTML = "";

  if (!favorites || favorites.length === 0) {
    favoritesEmpty.classList.remove("hidden");
    favoritesList.classList.add("hidden");
    return;
  }

  favoritesEmpty.classList.add("hidden");
  favoritesList.classList.remove("hidden");

  for (const city of favorites) {
    const li = document.createElement("li");
    li.className = "favorite-item-loading";

    const span = document.createElement("span");
    span.className = "favorite-city";
    span.textContent = `${city.name} • Loading...`;
    
    const removeBtn = document.createElement("button");
    removeBtn.textContent = "✕";
    removeBtn.className = "remove-fav";
    removeBtn.addEventListener("click", () => {
      const updated = favorites.filter((c) => c.name !== city.name);
      saveFavorites(updated);
      renderFavorites();
      addActivityLog(`Menghapus ${city.name} dari favorit`);
    });

    li.appendChild(span);
    li.appendChild(removeBtn);
    favoritesList.appendChild(li);

    const weatherData = await fetchFavoriteWeather(city);
    
    if (weatherData) {
      const unit = currentUnit === "metric" ? "°C" : "°F";
      const emoji = getWeatherEmoji(weatherData.icon);
      span.innerHTML = `
        <span class="fav-city-name">${city.name}</span>
        <span class="fav-weather">${weatherData.temp}${unit} ${emoji}</span>
      `;
      li.className = "";
      
      span.style.cursor = "pointer";
      span.addEventListener("click", () => {
        currentCity = city;
        cityInput.value = city.name;
        fetchAllWeather();
      });
    } else {
      span.textContent = `${city.name} • Error`;
    }
  }
}

function addCurrentToFavorites() {
  if (!currentCity) {
    alert("Pilih kota terlebih dahulu!");
    return;
  }

  const favorites = loadFavorites();
  const exists = favorites.some((c) => c.name === currentCity.name);
  if (exists) {
    alert("Kota sudah ada di favorit!");
    return;
  }

  favorites.push(currentCity);
  saveFavorites(favorites);
  renderFavorites(); 
  addActivityLog(`Menambahkan ${currentCity.name} ke favorit`);
  alert(`${currentCity.name} berhasil disimpan ke favorit!`);
}

function setUnit(unit) {
  if (unit === currentUnit) return;
  currentUnit = unit;
  localStorage.setItem(UNIT_KEY, unit);

  unitCBtn.classList.toggle("active", unit === "metric");
  unitFBtn.classList.toggle("active", unit === "imperial");

  if (currentCity) {
    fetchAllWeather();
  }
  
  renderFavorites();
  
  addActivityLog(`Mengubah unit ke ${unit === "metric" ? "Celsius" : "Fahrenheit"}`);
}

function initUnit() {
  const saved = localStorage.getItem(UNIT_KEY);
  if (saved === "metric" || saved === "imperial") {
    currentUnit = saved;
  }
  unitCBtn.classList.toggle("active", currentUnit === "metric");
  unitFBtn.classList.toggle("active", currentUnit === "imperial");
}

function setTheme(isDark) {
  document.body.setAttribute("data-theme", isDark ? "dark" : "light");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  themeToggle.checked = isDark;
  
  addActivityLog(`Mengubah tema ke ${isDark ? "Dark" : "Light"} mode`);
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || "light";
  setTheme(saved === "dark");
}

function startAutoUpdate() {
  if (autoUpdateTimer) clearInterval(autoUpdateTimer);
  autoUpdateTimer = setInterval(() => {
    if (currentCity) {
      fetchAllWeather();
      addActivityLog("Auto-refresh data cuaca");
    }
  }, 5 * 60 * 1000); 
}

searchBtn.addEventListener("click", async () => {
  const query = cityInput.value.trim();
  if (!query) return;

  try {
    const cities = await searchCity(query);
    if (cities.length === 0) {
      alert("Kota tidak ditemukan");
      return;
    }
    const city = cities[0];
    currentCity = {
      name: `${city.name}, ${city.country}${city.state ? " - " + city.state : ""}`,
      lat: city.lat,
      lon: city.lon,
    };
    fetchAllWeather();
  } catch (err) {
    alert("Terjadi kesalahan: " + err.message);
    console.error("Search error:", err);
  }
});

refreshBtn.addEventListener("click", () => {
  if (!currentCity) {
    alert("Pilih kota terlebih dahulu");
    return;
  }
  fetchAllWeather();
  addActivityLog("Manual refresh");
});

unitCBtn.addEventListener("click", () => setUnit("metric"));
unitFBtn.addEventListener("click", () => setUnit("imperial"));

themeToggle.addEventListener("change", (e) => {
  setTheme(e.target.checked);
});

currentWeatherDiv.addEventListener("dblclick", () => {
  addCurrentToFavorites();
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-wrapper")) {
    suggestionsList.classList.add("hidden");
  }
});

(function init() {
  updateGreeting();
  initTheme();
  initUnit();
  renderFavorites();
  renderActivityLog();
  startAutoUpdate();
  
  addActivityLog("Aplikasi dimulai");
})();
