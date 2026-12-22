$(document).ready(function () {
    let latitude;
    let longitude;
    let place = "";
    let weatherData;

    const weatherCodes = {
        0: ["Clear Sky", "☀️"],
        1: ["Mainly Clear", "🌤️"],
        2: ["Partly Cloudy", "⛅"],
        3: ["Overcast", "☁️"],
        45: ["Fog", "🌫️"],
        48: ["Fog", "🌫️"],
        51: ["Light Drizzle", "🌦️"],
        53: ["Drizzle", "🌦️"],
        55: ["Heavy Drizzle", "🌧️"],
        56: ["Freezing Drizzle", "🌧️"],
        57: ["Freezing Drizzle", "🌧️"],
        61: ["Slight Rain", "🌧️"],
        63: ["Moderate Rain", "🌧️"],
        65: ["Heavy Rain", "🌧️"],
        66: ["Freezing Rain", "🌧️"],
        67: ["Heavy Freezing Rain", "🌧️"],
        71: ["Slight Snow", "🌨️"],
        73: ["Moderate Snow", "❄️"],
        75: ["Heavy Snow", "❄️"],
        77: ["Snow Grains", "❄️"],
        80: ["Rain Showers", "🌦️"],
        81: ["Moderate Showers", "🌧️"],
        82: ["Heavy Showers", "⛈️"],
        85: ["Snow Showers", "🌨️"],
        86: ["Heavy Snow", "❄️"],
        95: ["Thunderstorm", "⛈️"],
        96: ["Thunderstorm with Hail", "⛈️"],
        99: ["Heavy Thunderstorm", "⛈️"]
    };

    function getWeather(lat, lon) {
        $.ajax({
            url: "https://api.open-meteo.com/v1/forecast",
            method: "GET",
            data: {
                latitude: lat,
                longitude: lon,
                current:
                    "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation",
                daily:
                    "weather_code,temperature_2m_max,temperature_2m_min",
                hourly:
                    "temperature_2m,apparent_temperature,precipitation_probability,weather_code",
                forecast_days: 7,
                timezone: "auto",
                temperature_unit: $("#unitSelect").val()
            }

        }).done(function (response) {

            weatherData = response;
            displayCurrentWeather(response);
            displayDailyForecast(response);

            $("#forecastDate").attr("min", response.daily.time[0]);
            $("#forecastDate").attr("max", response.daily.time[6]);
            $("#forecastDate").val(response.daily.time[0]);

            displayHourlyForecast(response);
            $("#message").text("");

        }).fail(function () {
            $("#message").text("Unable to get weather information.");
        });

    }

    function displayCurrentWeather(response) {
        let current = response.current;
        let weather = weatherCodes[current.weather_code] || ["Unknown Weather", "🌤️"];
        let unit = response.current_units.temperature_2m;
        $("#cityName").text(place);
        let date = new Date(current.time);
        $("#currentDate").text(
            date.toLocaleDateString("en-US", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            })
        );

        $("#weatherIcon").text(weather[1]);
        $("#temperature").text(
            Math.round(current.temperature_2m) + unit
        );

        $("#weatherDescription").text(weather[0]);
        $("#feelsLike").text(Math.round(current.apparent_temperature) + unit);
        $("#humidity").text(current.relative_humidity_2m + "%");

        $("#wind").text(current.wind_speed_10m + " " + response.current_units.wind_speed_10m);
        $("#precipitation").text(current.precipitation + " " + response.current_units.precipitation);
    }
    function displayDailyForecast(response) {
        let daily = response.daily;
        let container = $("#dailyForecast");
        container.empty();
        for (let i = 0; i < daily.time.length; i++) {
            let date = new Date(daily.time[i] + "T00:00:00");
            let day = date.toLocaleDateString("en-US", {
                weekday: "short"
            });
            let weather = weatherCodes[daily.weather_code[i]] || ["Unknown", "🌤️"];
            let maxTemp = Math.round(daily.temperature_2m_max[i]);
            let minTemp = Math.round(daily.temperature_2m_min[i]);
            let unit = response.daily_units.temperature_2m_max;
            let card = $("<div></div>").addClass("day-card");

            card.append($("<h4></h4>").text(day));
            card.append($("<span></span>").text(weather[1]));
            card.append($("<p></p>").text(weather[0]));
            card.append($("<h4></h4>").text(maxTemp + unit + " / " + minTemp + unit));
            container.append(card);
        }
    }

    function displayHourlyForecast(response) {

        let selectedDate = $("#forecastDate").val();
        let hourly = response.hourly;
        let container = $("#hourlyForecast");
        container.empty();
        let found = false;

        for (let i = 0; i < hourly.time.length; i++) {

            let dateTime = hourly.time[i];
            let datePart = dateTime.split("T")[0];
            if (datePart !== selectedDate) {
                continue;
            }
            found = true;

            let formattedTime = new Date(dateTime).toLocaleTimeString(
                "en-US",
                {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true
                }
            );

            let weather = weatherCodes[hourly.weather_code[i]] || ["Unknown", "🌤️"];
            let temperature = Math.round(hourly.temperature_2m[i]);
            let unit = response.hourly_units.temperature_2m;
            let card = $("<div></div>").addClass("hour-card");
            card.append($("<p></p>").text(formattedTime));
            card.append($("<span></span>").text(weather[1]));
            card.append($("<p></p>").text(weather[0]));
            card.append($("<h4></h4>").text(temperature + unit));
            container.append(card);
        }

        if (!found) {
            container.append($("<p></p>").text("No hourly forecast available."));
        }

    }

   function searchCity() {
    let city = $("#cityInput").val().trim();

    if (city === "") {
        $("#message").text("Please enter a city name.");
        return;
    }

    $("#message").text("Searching for city...");

    $.ajax({
        url: "https://geocoding-api.open-meteo.com/v1/search",
        method: "GET",
        data: {
            name: city,
            count: 10, 
            language: "en",
            format: "json"
        }
    }).done(function (response) {
        if (!response.results || response.results.length === 0) {
            $("#message").text("City not found.");
            return;
        }
        console.log(response);
        let exactMatch = response.results.find(
            (item) => {
                return item.name.toLowerCase() === city.toLowerCase()
            }
        );
        let result = exactMatch || response.results[0];

        latitude = result.latitude;
        longitude = result.longitude;

        place = result.name;
        if (result.country) {
            place += ", " + result.country;
        }

        getWeather(latitude, longitude);

    }).fail(function () {
        $("#message").text("Unable to search for this city.");
    });
}

    $("#searchBtn").on("click", function () {
        searchCity();
    });

    $("#cityInput").on("keydown", function (event) {
        if (event.key === "Enter") {
            searchCity();
        }
    });


     $("#locationBtn").on("click", function () {
        if (!navigator.geolocation) {
            $("#message").text("Geolocation is not supported.");
            return;
        }

        navigator.geolocation.getCurrentPosition(
            function (position) {
                latitude = position.coords.latitude;
                longitude = position.coords.longitude;
                $.ajax({
                    url: "https://nominatim.openstreetmap.org/reverse",
                    method: "GET",
                    data: {
                        lat: latitude,
                        lon: longitude,
                        format: "json"
                    }
                }).done(function (response) {

                    let address = response.address || {};
                    console.log(response);
                    let district = address.state_district || "";
                    place = address.city || district || address.country || address.town || address.village || "Your Location";
                    if (address.country) {
                        place += ", " + address.country;
                    }
                    getWeather(latitude, longitude);
                }).fail(function () {
                    place = "Your Location";
                    getWeather(latitude, longitude);

                });
            },
            function () {
                $("#message").text("Unable to access location. Allow location permission.");
            }
        );
    });

    $("#unitSelect").on("change", function () {
        if (latitude !== undefined && longitude !== undefined) {
            getWeather(latitude, longitude);

        }
    });

    $("#forecastDate").on("change", function () {
        if (weatherData) {
            displayHourlyForecast(weatherData);
        }
    });
    $("#locationBtn").trigger("click");

});
