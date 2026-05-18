/* =========================================
   Weather Widget Script
   ========================================= */

(function () {
  var emojiEl = document.getElementById('weather-emoji');
  var tempEl = document.getElementById('weather-temp');
  var labelEl = document.getElementById('weather-label');
  var cityEl = document.getElementById('weather-city');
  var widgetEl = document.getElementById('weather-widget');

  function showFallbackMessage(message) {
    emojiEl.textContent = '\uD83D\uDCCD';
    tempEl.textContent  = '--';
    labelEl.textContent = message || 'Enable location to see your weather';
    cityEl.textContent  = '';
    widgetEl.classList.add('weather-visible');
  }

  function fetchJsonWithTimeout(url, timeoutMs) {
    var controller = new AbortController();
    var timerId = setTimeout(function () {
      controller.abort();
    }, timeoutMs);

    return fetch(url, { signal: controller.signal })
      .then(function (response) {
        clearTimeout(timerId);
        if (!response.ok) {
          throw new Error('Request failed');
        }
        return response.json();
      })
      .catch(function (error) {
        clearTimeout(timerId);
        throw error;
      });
  }

  if (!navigator.geolocation) {
    showFallbackMessage('Location not supported on this browser');
    return;
  }

  function getWeatherInfo(code) {
    if (code === 0)        return { emoji: '\u2600\uFE0F',  label: 'Clear' };
    if (code === 1)        return { emoji: '\uD83C\uDF24\uFE0F', label: 'Mainly Clear' };
    if (code === 2)        return { emoji: '\u26C5',  label: 'Partly Cloudy' };
    if (code === 3)        return { emoji: '\u2601\uFE0F',  label: 'Overcast' };
    if (code <= 48)        return { emoji: '\uD83C\uDF2B\uFE0F', label: 'Foggy' };
    if (code <= 55)        return { emoji: '\uD83C\uDF26\uFE0F', label: 'Drizzle' };
    if (code <= 65)        return { emoji: '\uD83C\uDF27\uFE0F', label: 'Rain' };
    if (code <= 77)        return { emoji: '\u2744\uFE0F',  label: 'Snow' };
    if (code <= 82)        return { emoji: '\uD83C\uDF27\uFE0F', label: 'Showers' };
    if (code <= 86)        return { emoji: '\uD83C\uDF28\uFE0F', label: 'Snow Showers' };
    return                        { emoji: '\u26C8\uFE0F',  label: 'Thunderstorm' };
  }

  navigator.geolocation.getCurrentPosition(
    function (pos) {
      var lat = pos.coords.latitude;
      var lon = pos.coords.longitude;

      fetchJsonWithTimeout(
        'https://api.open-meteo.com/v1/forecast' +
        '?latitude=' + lat +
        '&longitude=' + lon +
        '&current=temperature_2m,weather_code' +
        '&temperature_unit=fahrenheit' +
        '&timezone=auto',
        6000
      )
      .then(function (weather) {

        if (!weather || !weather.current || typeof weather.current.temperature_2m !== 'number') {
          showFallbackMessage('Could not load weather right now');
          return;
        }

        var temp = Math.round(weather.current.temperature_2m);
        var code = weather.current.weather_code;
        if (typeof code !== 'number') {
          code = weather.current.weathercode;
        }
        var info = getWeatherInfo(code);

        emojiEl.textContent = info.emoji;
        tempEl.textContent  = temp + '\u00B0F';
        labelEl.textContent = info.label;
        cityEl.textContent  = 'Local area';
        widgetEl.classList.add('weather-visible');

        // City lookup is optional; weather should still render if this fails.
        fetchJsonWithTimeout(
          'https://nominatim.openstreetmap.org/reverse' +
          '?lat=' + lat +
          '&lon=' + lon +
          '&format=json',
          4000
        )
        .then(function (geo) {
          var addr = (geo && geo.address) || {};
          var city = addr.city || addr.town || addr.village || addr.county || 'Local area';
          cityEl.textContent = city;
        })
        .catch(function () {
          // Keep weather visible; city name is non-critical.
        });
      })
      .catch(function () {
        showFallbackMessage('Could not load weather right now');
      });
    },
    function (error) {
      if (error && error.code === 1) {
        showFallbackMessage('Enable location to see your weather');
        return;
      }
      if (error && error.code === 3) {
        showFallbackMessage('Location timed out. Please try again');
        return;
      }
      showFallbackMessage('Could not get your location');
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
  );
}());
