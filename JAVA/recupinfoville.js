document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('postalCodeForm');
    const postalCodeInput = document.getElementById('postalCode');
    const citySelect = document.getElementById('citySelect');
    const weatherFormContainer = document.getElementById('weatherFormContainer');
    const weatherInfo = document.getElementById('weatherInfo');
    const searchButton = form?.querySelector('button[type="submit"]');

    const forecastSelect = document.getElementById('forecastSelect');
    const weatherCards = document.getElementById('weatherCards');
    const refreshButton = document.getElementById('refreshButton');
    const infoForm = document.getElementById('infoForm');

    if (!form || !postalCodeInput || !citySelect || !weatherFormContainer) return;

    const setInfo = (message = '', type = '') => {
        if (!weatherInfo) return;
        weatherInfo.textContent = message;
        weatherInfo.classList.remove('loading', 'success', 'error');
        if (type) weatherInfo.classList.add(type);
    };

    const setSearchLoading = (isLoading) => {
        if (searchButton) searchButton.disabled = isLoading;
        postalCodeInput.disabled = isLoading;
        citySelect.disabled = isLoading;
    };

    const resetWeatherUI = () => {
        if (forecastSelect) {
            forecastSelect.style.display = 'none';
            forecastSelect.innerHTML = '<option value="">--Sélectionnez une date--</option>';
        }
        if (weatherCards) weatherCards.innerHTML = '';
        if (refreshButton) refreshButton.style.display = 'none';
        if (infoForm) infoForm.style.display = 'block';
        document.dispatchEvent(new CustomEvent('app:resetWeatherUI'));
        document.dispatchEvent(new CustomEvent('weather:reset'));
    };

    const FETCH_TIMEOUT_MS = 10000;

    const fetchJSONWithTimeout = async (url, timeoutMs = FETCH_TIMEOUT_MS) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok) throw new Error('Aucune commune trouvée pour ce code postal.');
            return await response.json();
        } finally {
            clearTimeout(timer);
        }
    };

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const codePostal = postalCodeInput.value.trim();
        if (!/^\d{5}$/.test(codePostal)) {
            alert('Veuillez entrer un code postal valide de 5 chiffres.');
            return;
        }

        resetWeatherUI();
        citySelect.innerHTML = '<option value="">--Sélectionnez une ville--</option>';
        citySelect.style.display = 'none';
        weatherFormContainer.style.display = 'none';

        form.setAttribute('aria-busy', 'true');
        setSearchLoading(true);
        setInfo('Recherche des communes...', 'loading');

        try {
            const communes = await fetchJSONWithTimeout(
                `https://geo.api.gouv.fr/communes?codePostal=${encodeURIComponent(codePostal)}&fields=nom,code&format=json`
            );
            if (!Array.isArray(communes) || communes.length === 0) throw new Error('Aucune commune trouvée pour ce code postal.');

            const communesFiltrees = communes
                .filter(c => c?.nom && c?.code)
                .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

            if (communesFiltrees.length === 0) throw new Error('Aucune commune exploitable trouvée.');

            communesFiltrees.forEach(commune => {
                const option = document.createElement('option');
                option.value = commune.code;
                option.textContent = commune.nom;
                citySelect.appendChild(option);
            });

            citySelect.style.display = 'block';
            weatherFormContainer.style.display = 'block';
            citySelect.focus();
            setInfo(`${communesFiltrees.length} commune(s) trouvée(s).`, 'success');
        } catch (error) {
            if (error.name === 'AbortError') {
                setInfo('Le service met trop de temps à répondre.', 'error');
                return;
            }
            console.error('Erreur communes:', error);
            alert(error.message || 'Erreur réseau.');
            setInfo(error.message || 'Erreur réseau.', 'error');
        } finally {
            form.setAttribute('aria-busy', 'false');
            setSearchLoading(false);
        }
    });
});