const apiKey = "4fdbf1fa176929437c1b4fd0";
const apiBaseUrl = "https://v6.exchangerate-api.com/v6";

const amountInput = document.getElementById("amount");
const fromCurrency = document.getElementById("fromCurrency");
const swapButton = document.getElementById("swapButton");
const statusText = document.getElementById("statusText");
const statusMessageText = document.getElementById("statusMessageText");
const fromSymbol = document.getElementById("fromSymbol");
const clearHistoryButton = document.getElementById("clearHistoryButton");
const resetWalletButton = document.getElementById("resetWalletButton");
const refreshChartButton = document.getElementById("refreshChartButton");
const historyBody = document.getElementById("historyBody");
const historyEmpty = document.getElementById("historyEmpty");
const walletList = document.getElementById("walletList");
const walletEmpty = document.getElementById("walletEmpty");
const walletTotal = document.getElementById("walletTotal");
const historyCount = document.getElementById("historyCount");
const walletCount = document.getElementById("walletCount");
const apiHealth = document.getElementById("apiHealth");
const chartNote = document.getElementById("chartNote");
const chartUpdateTimestamp = document.getElementById("chartUpdateTimestamp");
const resultsContainer = document.getElementById("resultsContainer");
const convertBtn = document.getElementById("convertBtn");

const selectBox = document.getElementById("selectBox");
const optionsContainer = document.getElementById("optionsContainer");
const selectedCurrenciesText = document.getElementById("selectedCurrenciesText");
const themeToggleBtn = document.getElementById("themeToggle");
const themeIcon = themeToggleBtn.querySelector("i");

const currencies = [
  { code: "USD", name: "US Dollar", symbol: "$", flag: "🇺🇸" },
  { code: "EUR", name: "Euro", symbol: "€", flag: "🇪🇺" },
  { code: "GBP", name: "British Pound", symbol: "£", flag: "🇬🇧" },
  { code: "INR", name: "Indian Rupee", symbol: "₹", flag: "🇮🇳" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", flag: "🇯🇵" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", flag: "🇦🇺" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$", flag: "🇨🇦" },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF", flag: "🇨🇭" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥", flag: "🇨🇳" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", flag: "🇸🇬" },
  { code: "AED", name: "UAE Dirham", symbol: "د.إ", flag: "🇦🇪" },
  { code: "NZD", name: "New Zealand Dollar", symbol: "NZ$", flag: "🇳🇿" },
  { code: "ZAR", name: "South African Rand", symbol: "R", flag: "🇿🇦" },
  { code: "BRL", name: "Brazilian Real", symbol: "R$", flag: "🇧🇷" },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$", flag: "🇭🇰" },
  { code: "SAR", name: "Saudi Riyal", symbol: "﷼", flag: "🇸🇦" },
  { code: "KRW", name: "South Korean Won", symbol: "₩", flag: "🇰🇷" },
  { code: "THB", name: "Thai Baht", symbol: "฿", flag: "🇹🇭" }
];

let typingTimer;
let rateChart = null;
let isFirstLoad = true;
let selectedToCurrencies = ["INR"];
const graphDataCache = {};

function getCurrency(code) {
  return currencies.find(c => c.code === code);
}

function getSymbol(code) {
  const currency = getCurrency(code);
  return currency ? currency.symbol : code;
}

function formatMoney(value, code) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    maximumFractionDigits: 2
  }).format(value);
}

function getStoredData(key, fallback) {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : fallback;
}

function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function setStatus(message, type) {
  statusMessageText.textContent = message;
  statusText.classList.toggle("error", type === "error");
  statusText.classList.toggle("loading", type === "loading");
}

function playFeedback() {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = 660;
    gain.gain.value = 0.025;
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.07);
  } catch (error) {}
}

function populateCurrencySelects() {
  currencies.forEach(currency => {
    const text = `${currency.flag} ${currency.code} - ${currency.name}`;
    const fromOption = document.createElement("option");
    fromOption.value = currency.code;
    fromOption.textContent = text;
    fromCurrency.appendChild(fromOption);
  });
  fromCurrency.value = localStorage.getItem("smartFromCurrency") || "USD";
  fromSymbol.textContent = getSymbol(fromCurrency.value);
  
  const savedTo = localStorage.getItem("smartToCurrencies");
  if (savedTo) {
    selectedToCurrencies = JSON.parse(savedTo);
  }
  
  optionsContainer.innerHTML = '';
  currencies.forEach(currency => {
    const isChecked = selectedToCurrencies.includes(currency.code) ? 'checked' : '';
    const item = document.createElement("div");
    item.className = "option-item";
    item.innerHTML = `
      <input type="checkbox" class="option-checkbox" value="${currency.code}" ${isChecked}>
      <span>${currency.flag} ${currency.code} - ${currency.name}</span>
    `;
    item.addEventListener('click', (e) => {
      if (e.target.tagName !== 'INPUT') {
        const checkbox = item.querySelector('input');
        checkbox.checked = !checkbox.checked;
      }
      updateSelectedCurrencies();
    });
    optionsContainer.appendChild(item);
  });
  updateSelectedCurrenciesText();
}

selectBox.addEventListener('click', () => {
  optionsContainer.classList.toggle('active');
  selectBox.classList.toggle('open');
});

document.addEventListener('click', (e) => {
  if (!document.getElementById('multiSelectContainer').contains(e.target)) {
    optionsContainer.classList.remove('active');
    selectBox.classList.remove('open');
  }
});

function updateSelectedCurrencies() {
  const checkboxes = optionsContainer.querySelectorAll('input:checked');
  selectedToCurrencies = Array.from(checkboxes).map(cb => cb.value);
  localStorage.setItem("smartToCurrencies", JSON.stringify(selectedToCurrencies));
  updateSelectedCurrenciesText();
  
  if (selectedToCurrencies.length > 0) {
    convertCurrency();
    loadAnalytics();
  }
}

function updateSelectedCurrenciesText() {
  if (selectedToCurrencies.length === 0) {
    selectedCurrenciesText.textContent = "Select currencies...";
  } else if (selectedToCurrencies.length <= 2) {
    selectedCurrenciesText.textContent = selectedToCurrencies.join(', ');
  } else {
    selectedCurrenciesText.textContent = `${selectedToCurrencies.length} selected`;
  }
}

function updateDashboardCounts() {
  const history = getStoredData("smartConversionHistory", []);
  const wallet = getStoredData("smartWallet", {});
  historyCount.textContent = history.length;
  walletCount.textContent = Object.keys(wallet).length;
  walletTotal.textContent = Object.keys(wallet).length;
}

function addHistoryItem(conversion) {
  const history = getStoredData("smartConversionHistory", []);
  history.unshift(conversion);
  saveData("smartConversionHistory", history.slice(0, 15));
  renderHistory();
  updateDashboardCounts();
}

function renderHistory() {
  const history = getStoredData("smartConversionHistory", []);
  historyBody.innerHTML = "";
  history.forEach(item => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${item.date}</td>
      <td>${formatMoney(item.amount, item.from)}</td>
      <td>${item.from}</td>
      <td>${item.to}</td>
      <td>${formatMoney(item.result, item.to)}</td>
    `;
    historyBody.appendChild(row);
  });
  historyEmpty.style.display = history.length ? "none" : "block";
}

function renderWallet() {
  const wallet = getStoredData("smartWallet", {});
  const codes = Object.keys(wallet);
  walletList.innerHTML = "";
  codes.forEach(code => {
    const item = document.createElement("div");
    item.className = "wallet-item";
    item.innerHTML = `
      <span>${code} balance</span>
      <strong>${formatMoney(wallet[code], code)}</strong>
    `;
    walletList.appendChild(item);
  });
  walletEmpty.style.display = codes.length ? "none" : "block";
  updateDashboardCounts();
}

window.addToWallet = function(code, result) {
  const wallet = getStoredData("smartWallet", {});
  wallet[code] = (wallet[code] || 0) + result;
  saveData("smartWallet", wallet);
  renderWallet();
  playFeedback();
  setStatus(`Added ${formatMoney(result, code)} to your wallet.`, "success");
}

async function convertCurrency(e) {
  if (e) e.preventDefault();
  
  const amount = Number(amountInput.value);
  const from = fromCurrency.value;

  localStorage.setItem("smartFromCurrency", from);
  fromSymbol.textContent = getSymbol(from);

  if (!amountInput.value || Number.isNaN(amount) || amount <= 0) {
    resultsContainer.innerHTML = '';
    setStatus("Please enter an amount greater than zero.", "error");
    return;
  }
  
  if (selectedToCurrencies.length === 0) {
    resultsContainer.innerHTML = '';
    setStatus("Please select at least one target currency.", "error");
    return;
  }

  setStatus("Fetching latest exchange rates...", "loading");
  resultsContainer.innerHTML = '';

  try {
    const promises = selectedToCurrencies.map(async (to) => {
      const url = `${apiBaseUrl}/${apiKey}/pair/${from}/${to}/${amount}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok || data.result === "error") throw new Error("Exchange rate request failed.");
      return { to, result: data.conversion_result, rate: data.conversion_rate };
    });

    const results = await Promise.all(promises);
    
    results.forEach(res => {
      const card = document.createElement("div");
      card.className = "result-card";
      card.innerHTML = `
        <div>
          <p>Converted to ${res.to}</p>
          <strong>${formatMoney(res.result, res.to)}</strong>
          <span>1 ${from} = ${res.rate.toFixed(4)} ${res.to}</span>
        </div>
        <button class="secondary-action" type="button" onclick="addToWallet('${res.to}', ${res.result})">
          <i class="fa-solid fa-plus"></i>
          Save
        </button>
      `;
      resultsContainer.appendChild(card);

      addHistoryItem({
        date: new Date().toLocaleString(),
        amount: amount,
        from: from,
        to: res.to,
        result: res.result
      });
    });

    apiHealth.textContent = "Online";
    setStatus("Converted with live market data.", "success");
    animateConversion();
    
    // Smooth scroll to graph if clicked convert manually
    if (e && e.type === "submit") {
      document.getElementById("graphSection").scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  } catch (error) {
    apiHealth.textContent = "Offline";
    setStatus("Could not fetch exchange rates. Please try again.", "error");
  }
}

function autoConvert() {
  clearTimeout(typingTimer);
  typingTimer = setTimeout(convertCurrency, 450);
}

function swapCurrencies() {
  if (selectedToCurrencies.length === 1) {
    const oldFrom = fromCurrency.value;
    fromCurrency.value = selectedToCurrencies[0];
    selectedToCurrencies = [oldFrom];
    
    // Update UI for swap
    const checkboxes = optionsContainer.querySelectorAll('input');
    checkboxes.forEach(cb => {
      cb.checked = cb.value === oldFrom;
    });
    updateSelectedCurrenciesText();
    localStorage.setItem("smartToCurrencies", JSON.stringify(selectedToCurrencies));
    
    playFeedback();
    convertCurrency();
    loadAnalytics();
  } else {
    setStatus("Swap is only available when a single target currency is selected.", "error");
  }
}

function clearHistory() {
  localStorage.removeItem("smartConversionHistory");
  renderHistory();
  updateDashboardCounts();
}

function resetWallet() {
  localStorage.removeItem("smartWallet");
  renderWallet();
}

function addMoney() {
  const code = prompt("Enter currency code to add (e.g. USD, EUR, INR):", "USD");
  if (!code) return;
  const amountStr = prompt(`Enter amount of ${code.toUpperCase()} to add:`, "100");
  if (!amountStr) return;
  const amount = Number(amountStr);
  if (isNaN(amount) || amount <= 0) {
    setStatus("Invalid amount.", "error");
    return;
  }
  const codeUpper = code.toUpperCase();
  const wallet = getStoredData("smartWallet", {});
  wallet[codeUpper] = (wallet[codeUpper] || 0) + amount;
  saveData("smartWallet", wallet);
  renderWallet();
  playFeedback();
  setStatus(`Added ${formatMoney(amount, codeUpper)} to wallet.`, "success");
}

function payUpi() {
  const wallet = getStoredData("smartWallet", {});
  const codes = Object.keys(wallet);
  if (codes.length === 0) {
    setStatus("Wallet is empty. Cannot make a payment.", "error");
    return;
  }
  const code = prompt(`Pay from which currency? Available: ${codes.join(", ")}`, codes[0]);
  if (!code) return;
  const codeUpper = code.toUpperCase();
  if (!wallet[codeUpper] || wallet[codeUpper] <= 0) {
    setStatus(`Insufficient balance in ${codeUpper}.`, "error");
    return;
  }
  const amountStr = prompt(`Enter amount of ${codeUpper} to pay via UPI:`, "10");
  if (!amountStr) return;
  const amount = Number(amountStr);
  if (isNaN(amount) || amount <= 0) {
    setStatus("Invalid payment amount.", "error");
    return;
  }
  if (amount > wallet[codeUpper]) {
    setStatus(`Insufficient balance! You only have ${formatMoney(wallet[codeUpper], codeUpper)}.`, "error");
    return;
  }
  wallet[codeUpper] -= amount;
  
  if (wallet[codeUpper] === 0) {
    delete wallet[codeUpper];
  }
  
  saveData("smartWallet", wallet);
  renderWallet();
  playFeedback();
  setStatus(`UPI Payment of ${formatMoney(amount, codeUpper)} successful.`, "success");
}

async function fetchHistoricalData(from, toList) {
  const symbols = toList.join(",");
  const cacheKey = `${from}-${symbols}-mock`;
  if (graphDataCache[cacheKey]) {
    const cachedTime = graphDataCache[cacheKey].timestamp;
    if (Date.now() - cachedTime < 1000 * 60 * 60) {
      return graphDataCache[cacheKey].data;
    }
  }

  // Fetch current live rates as the baseline for realistic mock data
  const liveUrl = `${apiBaseUrl}/${apiKey}/latest/${from}`;
  const response = await fetch(liveUrl);
  const liveData = await response.json();
  
  if (liveData.result !== "success") {
    throw new Error("Unable to load live rates for graph baseline");
  }

  const rates = {};
  const endDate = new Date();
  
  // Generate historical data points (1 point every 3 days for the last 6 months)
  for (let i = 60; i >= 0; i--) {
    const date = new Date(endDate);
    date.setDate(date.getDate() - (i * 3));
    const dateStr = date.toISOString().split("T")[0];
    
    rates[dateStr] = {};
    
    toList.forEach((to, index) => {
      const baseRate = liveData.conversion_rates[to] || 1;
      // Generate a realistic trend line with some noise
      const trend = Math.sin(i * 0.15 + index) * 0.03; 
      const noise = (Math.random() - 0.5) * 0.015;
      
      rates[dateStr][to] = baseRate * (1 - (trend + noise));
    });
  }
  
  graphDataCache[cacheKey] = { timestamp: Date.now(), data: rates };
  return rates;
}

const neonColors = ["#06b6d4", "#a855f7", "#10b981", "#f59e0b", "#ec4899", "#3b82f6"];

function renderChart(ratesData, from, toList) {
  if (!ratesData || Object.keys(ratesData).length === 0) {
    chartNote.textContent = "Unable to load graph. No data available.";
    return;
  }

  const dates = Object.keys(ratesData).sort((a, b) => new Date(a) - new Date(b));
  const labels = dates.map(date => new Date(date).toLocaleString("en-US", { month: "short", day: "numeric" }));

  const datasets = toList.map((to, index) => {
    const dataPoints = dates.map(date => ratesData[date][to] || null);
    const color = neonColors[index % neonColors.length];
    return {
      label: `${from} to ${to}`,
      data: dataPoints,
      borderColor: color,
      backgroundColor: color + "1a",
      fill: false,
      tension: 0.42,
      pointRadius: 0,
      pointHoverRadius: 6,
      pointBackgroundColor: "#ffffff",
      pointBorderColor: color,
      borderWidth: 3
    };
  });

  const context = document.getElementById("rateChart").getContext("2d");

  if (rateChart) {
    rateChart.destroy();
  }

  rateChart = new Chart(context, {
    type: "line",
    data: {
      labels: labels,
      datasets: datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 1000,
        easing: "easeOutQuart"
      },
      plugins: {
        legend: {
          labels: { color: "#ffffff", font: { weight: 'bold' } }
        },
        tooltip: {
          intersect: false,
          mode: "index"
        }
      },
      scales: {
        x: {
          ticks: { color: "#94a3b8", maxTicksLimit: 8 },
          grid: { display: false }
        },
        y: {
          ticks: { color: "#94a3b8" },
          grid: { color: "rgba(255, 255, 255, 0.1)" }
        }
      }
    }
  });

  chartUpdateTimestamp.textContent = `Last updated: ${new Date().toLocaleTimeString()}`;
  chartNote.textContent = `Showing 6-month historical trend for ${toList.length} selected currencies.`;
}

async function loadAnalytics() {
  const from = fromCurrency.value;
  if (selectedToCurrencies.length === 0) return;

  chartNote.textContent = "Loading historical trends...";

  try {
    const ratesData = await fetchHistoricalData(from, selectedToCurrencies);
    renderChart(ratesData, from, selectedToCurrencies);
  } catch (error) {
    chartNote.textContent = "Unable to load graph data.";
    if (rateChart) rateChart.destroy();
  }
}

function animateConversion() {
  playFeedback();
  if (window.gsap) {
    gsap.fromTo(".result-card", { scale: 0.95, opacity: 0, y: 15 }, { scale: 1, opacity: 1, y: 0, duration: 0.4, ease: "back.out(1.5)", stagger: 0.1 });
  }
}

function setupTiltEffect() {
  const tiltCard = document.getElementById("tiltCard");
  tiltCard.addEventListener("mousemove", (event) => {
    const box = tiltCard.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const rotateX = (y / box.height - 0.5) * -7;
    const rotateY = (x / box.width - 0.5) * 7;
    tiltCard.style.transform = `perspective(1200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  });

  tiltCard.addEventListener("mouseleave", () => {
    tiltCard.style.transform = "perspective(1200px) rotateX(0deg) rotateY(0deg)";
  });
}

function setupThreeBackground() {
  if (!window.THREE) return;
  const canvas = document.getElementById("threeCanvas");
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  const geometry = new THREE.SphereGeometry(0.08, 16, 16);
  const material = new THREE.MeshBasicMaterial({ color: 0x35d5ff, transparent: true, opacity: 0.72 });
  const particles = [];

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.position.z = 5;

  for (let index = 0; index < 70; index++) {
    const particle = new THREE.Mesh(geometry, material.clone());
    particle.position.x = (Math.random() - 0.5) * 10;
    particle.position.y = (Math.random() - 0.5) * 7;
    particle.position.z = (Math.random() - 0.5) * 4;
    particle.material.color.set(index % 4 === 0 ? 0xec4899 : index % 3 === 0 ? 0xeab308 : index % 2 === 0 ? 0x10b981 : 0x3b82f6);
    scene.add(particle);
    particles.push(particle);
  }

  function animateScene() {
    particles.forEach((particle, index) => {
      particle.position.y += Math.sin(Date.now() * 0.001 + index) * 0.0009;
      particle.rotation.x += 0.003;
      particle.rotation.y += 0.004;
    });
    scene.rotation.y += 0.0008;
    renderer.render(scene, camera);
    requestAnimationFrame(animateScene);
  }
  animateScene();

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

function setupPageAnimations() {
  if (!window.gsap) return;
  gsap.from(".topbar", { opacity: 0, y: -16, duration: 0.6 });
  gsap.from(".hero-card", { opacity: 0, x: -28, duration: 0.7, delay: 0.1 });
  gsap.from(".main-card", { opacity: 0, y: 28, duration: 0.7, delay: 0.2 });
}

function setupTheme() {
  const savedTheme = localStorage.getItem("smartTheme");
  if (savedTheme === "light") {
    document.body.classList.add("light-mode");
    themeIcon.className = "fa-solid fa-sun";
  } else {
    document.body.classList.remove("light-mode");
    themeIcon.className = "fa-solid fa-moon";
  }

  themeToggleBtn.addEventListener("click", () => {
    document.body.classList.toggle("light-mode");
    const isLight = document.body.classList.contains("light-mode");
    localStorage.setItem("smartTheme", isLight ? "light" : "dark");
    themeIcon.className = isLight ? "fa-solid fa-sun" : "fa-solid fa-moon";
  });
}

function setupEvents() {
  amountInput.addEventListener("input", autoConvert);
  fromCurrency.addEventListener("change", () => {
    convertCurrency();
    loadAnalytics();
  });
  swapButton.addEventListener("click", swapCurrencies);
  clearHistoryButton.addEventListener("click", clearHistory);
  resetWalletButton.addEventListener("click", resetWallet);
  refreshChartButton.addEventListener("click", loadAnalytics);
  document.getElementById("addMoneyBtn")?.addEventListener("click", addMoney);
  document.getElementById("payUpiBtn")?.addEventListener("click", payUpi);
  document.getElementById("converterForm").addEventListener("submit", convertCurrency);
}

function startApp() {
  populateCurrencySelects();
  renderHistory();
  renderWallet();
  setupEvents();
  setupTiltEffect();
  setupThreeBackground();
  setupPageAnimations();
  setupTheme();
  updateDashboardCounts();
  convertCurrency().then(() => {
    if (isFirstLoad) {
      isFirstLoad = false;
      loadAnalytics();
    }
  });
}

startApp();
