document.addEventListener('DOMContentLoaded', () => {
    const citySelect = document.getElementById('citySelect');
    const daysInput = document.getElementById('days');
    const daysValue = document.getElementById('daysValue');
    const forecastSelect = document.getElementById('forecastSelect');
    const showForecastButton = document.getElementById('showForecast');
    const refreshButton = document.getElementById('refreshButton');
    const weatherCards = document.getElementById('weatherCards');
    const weatherInfo = document.getElementById('weatherInfo');
    const infoForm = document.getElementById('infoForm');
    const weatherDisplay = document.getElementById('weatherDisplay');
    const currentDate = document.getElementById('currentDate');

    if (!citySelect || !daysInput || !daysValue || !forecastSelect || !showForecastButton || !refreshButton || !weatherCards) return;

    const state = {
        data: null,
        days: Number(daysInput.value) || 3,
        selectedIndex: 0,
        options: null
    };

    let currentFetchController = null;

    const CACHE_TTL_MS = 15 * 60 * 1000;
    const API_TOKEN = (document.querySelector('meta[name="meteo-api-token"]')?.content || '').trim();

    const escapeHTML = (value) => String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');

    const toFiniteNumber = (value, fallback = null) => {
        const n = Number(value);
        return Number.isFinite(n) ? n : fallback;
    };

    const formatValue = (value, unit = '') => {
        const n = toFiniteNumber(value, null);
        if (n === null) return 'N/A';
        return `${n}${unit}`;
    };

    const cacheKey = (codeCommune, days) => `meteo:${codeCommune}:${days}`;
    const readCache = (key) => {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed?.ts || !parsed?.data) return null;
            if (Date.now() - parsed.ts > CACHE_TTL_MS) return null;
            return parsed.data;
        } catch {
            return null;
        }
    };
    const writeCache = (key, data) => {
        try { localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data })); } catch {}
    };

    const setInfo = (message = '', type = '') => {
        if (!weatherInfo) return;
        weatherInfo.textContent = message;
        weatherInfo.classList.remove('loading', 'success', 'error');
        if (type) weatherInfo.classList.add(type);
    };

    const updateCurrentDate = () => {
        if (!currentDate) return;
        currentDate.textContent = new Date().toLocaleDateString('fr-FR', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const updateDaysLabel = () => {
        state.days = Number(daysInput.value) || 1;
        daysValue.textContent = `${state.days} ${state.days > 1 ? 'jours' : 'jour'}`;
    };

    const applyBackground = (probarain, sunHours, cardId) => {
        const weatherCard = document.getElementById(`weather-card-${cardId}`);
        if (!weatherCard) return;

        let backgroundImage = 'url("IMAGES/couvert.png")';
        let textColorClass = 'text-blanc';

        if (probarain > 90 && sunHours <= 2) {
            backgroundImage = 'url("IMAGES/grandepluie.png")';
        } else if (probarain > 70 && sunHours <= 4) {
            backgroundImage = 'url("IMAGES/pluie_fort.png")';
        } else if (probarain > 40 && sunHours <= 6) {
            backgroundImage = 'url("IMAGES/pluie.png")';
        } else if (sunHours > 10 && probarain <= 10) {
            backgroundImage = 'url("IMAGES/grandsoleil.png")';
            textColorClass = 'text-noir';
        } else if (sunHours > 8 && probarain <= 20) {
            backgroundImage = 'url("IMAGES/soleil.png")';
        } else if (sunHours > 6 && probarain <= 30) {
            backgroundImage = 'url("IMAGES/partiellement_nuageux.png")';
            textColorClass = 'text-noir';
        } else if (sunHours > 4 && probarain <= 40) {
            backgroundImage = 'url("IMAGES/nuageux_clair.png")';
            textColorClass = 'text-noir';
        } else if (sunHours > 2 && probarain <= 50) {
            backgroundImage = 'url("IMAGES/nuageux.png")';
        }

        weatherCard.style.backgroundImage = backgroundImage;
        weatherCard.classList.remove('text-blanc', 'text-noir');
        weatherCard.classList.add(textColorClass);
    };

    const remplirSelecteurDates = (count) => {
        forecastSelect.innerHTML = '<option value="">--Sélectionnez une date--</option>';
        const baseDate = new Date();

        for (let i = 0; i < count; i += 1) {
            const d = new Date(baseDate);
            d.setDate(baseDate.getDate() + i);

            const option = document.createElement('option');
            option.value = String(i);
            option.textContent = d.toLocaleDateString('fr-FR', {
                weekday: 'long',
                day: '2-digit',
                month: 'long'
            });
            forecastSelect.appendChild(option);
        }

        forecastSelect.style.display = 'block';
    };

    const getWeatherIcon = (probarain, sunHours) => {
        if (probarain >= 80) return '🌧️';
        if (sunHours >= 8 && probarain <= 20) return '☀️';
        if (sunHours >= 4) return '⛅';
        return '☁️';
    };

    const setLoadingState = (loading) => {
        showForecastButton.disabled = loading || !API_TOKEN;
        forecastSelect.disabled = loading;
        refreshButton.disabled = loading;
        showForecastButton.textContent = loading ? 'Chargement...' : 'Afficher les prévisions';
        if (weatherDisplay) weatherDisplay.setAttribute('aria-busy', loading ? 'true' : 'false');
    };

    const buildDateLabels = (count) => {
        const baseDate = new Date();
        const labels = [];
        for (let i = 0; i < count; i += 1) {
            const d = new Date(baseDate);
            d.setDate(baseDate.getDate() + i);
            labels.push(d.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit' }));
        }
        return labels;
    };

    const emitWeatherData = () => {
        if (!state.data) return;
        const forecast = state.data.forecast.slice(0, state.days);
        const payload = {
            city: state.data.city?.name || '',
            labels: buildDateLabels(forecast.length),
            forecast,
            selectedIndex: state.selectedIndex
        };
        document.dispatchEvent(new CustomEvent('weather:data', { detail: payload }));
    };

    const emitWeatherReset = () => {
        document.dispatchEvent(new CustomEvent('weather:reset'));
    };

    const resetWeatherSection = () => {
        state.data = null;
        state.selectedIndex = 0;
        state.options = null;
        if (infoForm) infoForm.style.display = 'block';
        forecastSelect.style.display = 'none';
        forecastSelect.innerHTML = '<option value="">--Sélectionnez une date--</option>';
        weatherCards.innerHTML = '';
        refreshButton.style.display = 'none';
        setInfo('');
        setLoadingState(false);
        emitWeatherReset();
    };

    const fetchMeteo = async (codeCommune) => {
        if (!API_TOKEN) throw new Error('Configuration API manquante. Ajoutez le token météo dans la balise meta "meteo-api-token".');
        if (currentFetchController) currentFetchController.abort();
        currentFetchController = new AbortController();

        const key = cacheKey(codeCommune, state.days);
        const cached = readCache(key);
        if (cached) return cached;

        const response = await fetch(
            `https://api.meteo-concept.com/api/forecast/daily?insee=${encodeURIComponent(codeCommune)}&token=${encodeURIComponent(API_TOKEN)}`,
            { signal: currentFetchController.signal }
        );

        if (!response.ok) throw new Error('Erreur réseau ou serveur météo.');
        const data = await response.json();

        if (!data?.city?.name || !Array.isArray(data?.forecast) || data.forecast.length === 0) {
            throw new Error('Données météo indisponibles pour cette commune.');
        }

        writeCache(key, data);
        return data;
    };

    const renderForecastCard = () => {
        if (!state.data || !state.options) return;
        const previsions = state.data.forecast.slice(0, state.days);
        const prevision = previsions[state.selectedIndex];
        if (!prevision) return;

        const { latitude, longitude, rain, windSpeed, windDirection } = state.options;
        const icon = getWeatherIcon(prevision.probarain, prevision.sun_hours);

        weatherCards.innerHTML = `
            <div class="weather-card" id="weather-card-${state.selectedIndex}">
                <div class="weather-card-head">
                    <h2>${icon} Prévisions pour ${escapeHTML(state.data.city.name || 'Commune inconnue')}</h2>
                </div>
                <div class="weather-grid">
                    <p><strong>Température min :</strong> ${formatValue(prevision.tmin, '°C')}</p>
                    <p><strong>Température max :</strong> ${formatValue(prevision.tmax, '°C')}</p>
                    <p><strong>Probabilité de pluie :</strong> ${formatValue(prevision.probarain, '%')}</p>
                    <p><strong>Ensoleillement :</strong> ${formatValue(prevision.sun_hours, ' h')}</p>
                    ${rain ? `<p><strong>Cumul de pluie :</strong> ${formatValue(prevision.rr10, ' mm')}</p>` : ''}
                    ${windSpeed ? `<p><strong>Vent moyen :</strong> ${formatValue(prevision.wind10m, ' km/h')}</p>` : ''}
                    ${windDirection ? `<p><strong>Direction du vent :</strong> ${formatValue(prevision.dirwind10m, '°')}</p>` : ''}
                    ${latitude ? `<p><strong>Latitude :</strong> ${formatValue(state.data.city.latitude)}</p>` : ''}
                    ${longitude ? `<p><strong>Longitude :</strong> ${formatValue(state.data.city.longitude)}</p>` : ''}
                </div>
            </div>
        `;

        applyBackground(prevision.probarain, prevision.sun_hours, state.selectedIndex);
    };

    const refreshDateOptionsAndRender = () => {
        if (!state.data) return;
        const maxDays = Math.min(state.days, state.data.forecast.length);
        if (maxDays <= 0) {
            setInfo('Aucune prévision disponible.', 'error');
            return;
        }
        remplirSelecteurDates(maxDays);
        if (state.selectedIndex > maxDays - 1) state.selectedIndex = 0;
        forecastSelect.value = String(state.selectedIndex);
        renderForecastCard();
        emitWeatherData();
    };

    daysInput.addEventListener('input', () => {
        updateDaysLabel();
        refreshDateOptionsAndRender();
    });

    showForecastButton.addEventListener('click', async () => {
        const codeCommune = citySelect.value;
        if (!codeCommune) {
            alert('Veuillez sélectionner une ville.');
            return;
        }

        state.options = {
            latitude: document.getElementById('latitude')?.checked || false,
            longitude: document.getElementById('longitude')?.checked || false,
            rain: document.getElementById('rain')?.checked || false,
            windSpeed: document.getElementById('windSpeed')?.checked || false,
            windDirection: document.getElementById('windDirection')?.checked || false
        };
        state.days = Number(daysInput.value) || 1;

        setLoadingState(true);
        setInfo('Chargement des prévisions...', 'loading');

        try {
            state.data = await fetchMeteo(codeCommune);
            state.selectedIndex = 0;
            refreshDateOptionsAndRender();

            if (infoForm) infoForm.style.display = 'none';
            if (weatherDisplay) weatherDisplay.style.display = 'block';
            refreshButton.style.display = 'block';
            forecastSelect.focus();
            weatherCards.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setInfo('Prévisions chargées.', 'success');
        } catch (error) {
            if (error.name === 'AbortError') return;
            console.error('Erreur météo:', error);
            setInfo(error.message || 'Erreur lors de la récupération des données météo.', 'error');
        } finally {
            currentFetchController = null;
            setLoadingState(false);
        }
    });

    forecastSelect.onchange = () => {
        if (forecastSelect.value === '') return;
        state.selectedIndex = Number(forecastSelect.value);
        renderForecastCard();
        emitWeatherData();
    };

    refreshButton.addEventListener('click', () => {
        resetWeatherSection();
        state.days = Number(daysInput.value) || 3;
    });

    document.addEventListener('app:resetWeatherUI', resetWeatherSection);

    updateCurrentDate();
    updateDaysLabel();
    if (!API_TOKEN) {
        setInfo('Token API météo absent. Configurez la balise meta "meteo-api-token".', 'error');
        setLoadingState(false);
    }
});