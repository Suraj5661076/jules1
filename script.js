document.addEventListener('DOMContentLoaded', () => {
    // --- DATA ---
    const foodTruckData = {
        dailyCash: {
            startingCash: 0,
            todayLocation: "",
            fuelCosts: 0,
            ingredientCosts: {
                meat: 0,
                vegetables: 0,
                bread: 0,
                beverages: 0,
                condiments: 0
            },
            expectedSales: 0,
            weatherAdjustment: 1.0
        },
        locations: {
            "Select a Location": { distance: 0, fuelCost: 0 },
            downtown: { distance: 5, fuelCost: 12 },
            mall: { distance: 8, fuelCost: 20 },
            park: { distance: 3, fuelCost: 8 },
            businessDistrict: { distance: 12, fuelCost: 30 },
            festival: { distance: 15, fuelCost: 35 }
        },
        emergencyContacts: [
            { name: "Catering Contact 1", phone: "" },
            { name: "Catering Contact 2", phone: "" }
        ],
        weeklyProjections: []
    };

    let chart;

    // --- DOM ELEMENTS ---
    const dateTimeElement = document.getElementById('current-date-time');
    const survivalCashElement = document.getElementById('survival-cash');
    const startingCashInput = document.getElementById('starting-cash');
    const todayLocationSelect = document.getElementById('today-location');
    const fuelCostElement = document.getElementById('fuel-cost');
    const ingredientCostInputs = document.querySelectorAll('.ingredient-cost');
    const cashLeftAfterTodayElement = document.getElementById('cash-left-after-today');
    const weatherInfoElement = document.getElementById('weather-info');
    const expectedSalesInput = document.getElementById('expected-sales');
    const tomorrowLocationSelect = document.getElementById('tomorrow-location');
    const tomorrowIngredientsElement = document.getElementById('tomorrow-ingredients');
    const tomorrowFuelElement = document.getElementById('tomorrow-fuel');
    const daysUntilBrokeElement = document.getElementById('days-until-broke');
    const survivalStatusElement = document.getElementById('survival-status');
    const weeklyProjectionTable = document.getElementById('weekly-projection-table');
    const emergencyActionsSection = document.getElementById('emergency-actions');
    const skipLocationBtn = document.getElementById('skip-location');
    const reduceMenuBtn = document.getElementById('reduce-menu');
    const emergencyCateringBtn = document.getElementById('emergency-catering');
    const findSpotBtn = document.getElementById('find-spot');
    const cashFlowChartCanvas = document.getElementById('cash-flow-chart');

    // --- CORE CALCULATIONS ---
    const calculateDailyCash = () => {
        const { startingCash, fuelCosts, ingredientCosts, expectedSales, weatherAdjustment } = foodTruckData.dailyCash;
        const totalIngredientCosts = Object.values(ingredientCosts).reduce((a, b) => a + b, 0);
        const totalExpenses = fuelCosts + totalIngredientCosts;
        const weatherAdjustedSales = expectedSales * weatherAdjustment;
        const cashAfterToday = startingCash - totalExpenses + weatherAdjustedSales;

        updateSurvivalCash(cashAfterToday);
        cashLeftAfterTodayElement.textContent = `$${cashAfterToday.toFixed(2)}`;

        checkEmergencyAlerts(cashAfterToday, calculateDaysUntilBroke(cashAfterToday));
        generateWeeklyProjection(cashAfterToday);
        return cashAfterToday;
    };

    const calculateDaysUntilBroke = (currentCash) => {
        const { fuelCosts, ingredientCosts } = foodTruckData.dailyCash;
        const totalIngredientCosts = Object.values(ingredientCosts).reduce((a, b) => a + b, 0);
        const averageDailyExpenses = fuelCosts + totalIngredientCosts;

        if (averageDailyExpenses <= 0) return "∞";
        const days = Math.floor(currentCash / averageDailyExpenses);
        daysUntilBrokeElement.textContent = days;
        updateSurvivalStatus(days);
        return days;
    };

    const getWeatherMultiplier = (condition, temp) => {
        if (condition.includes('rain') || condition.includes('storm')) return 0.5;
        if (temp < 40) return 0.7;
        if (temp > 85) return 1.2;
        return 1.0;
    };

    const fetchWeather = async (location) => {
        const API_KEY = "YOUR_API_KEY"; // User provides their free key
        if (!location || location === "Select a Location" || API_KEY === "YOUR_API_KEY") {
            weatherInfoElement.innerHTML = '<p>Select a location and add your API key to see weather.</p>';
            return;
        }
        weatherInfoElement.innerHTML = '<p>Fetching weather...</p>';
        try {
            const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${location}&appid=${API_KEY}&units=imperial`);
            if (!response.ok) throw new Error('Weather data not found.');
            const data = await response.json();

            const condition = data.weather[0].description;
            const temp = Math.round(data.main.temp);
            const adjustment = getWeatherMultiplier(condition, temp);

            foodTruckData.dailyCash.weatherAdjustment = adjustment;
            weatherInfoElement.innerHTML = `
                <p class="text-lg font-semibold">${location.charAt(0).toUpperCase() + location.slice(1)} Weather</p>
                <p>${condition}, ${temp}°F</p>
                <p class="font-bold">Sales Adjustment: ${(adjustment * 100 - 100).toFixed(0)}%</p>
            `;
        } catch (error) {
            weatherInfoElement.innerHTML = `<p class="text-red-500">${error.message}</p>`;
            foodTruckData.dailyCash.weatherAdjustment = 1.0;
        }
        calculateDailyCash();
    };

    // --- UI UPDATES ---
    const updateDateTime = () => {
        const now = new Date();
        dateTimeElement.textContent = now.toLocaleString();
    };

    const updateSurvivalCash = (amount) => {
        survivalCashElement.textContent = `$${amount.toFixed(2)}`;
        survivalCashElement.classList.remove('safe', 'caution', 'danger');
        if (amount > 500) {
            survivalCashElement.classList.add('safe');
        } else if (amount >= 200) {
            survivalCashElement.classList.add('caution');
        } else {
            survivalCashElement.classList.add('danger');
        }
    };

    const updateSurvivalStatus = (days) => {
        survivalStatusElement.classList.remove('safe', 'caution', 'danger');
        if (days >= 7) {
            survivalStatusElement.textContent = 'SAFE';
            survivalStatusElement.classList.add('safe');
        } else if (days >= 3) {
            survivalStatusElement.textContent = 'CAUTION';
            survivalStatusElement.classList.add('caution');
        } else {
            survivalStatusElement.textContent = 'DANGER';
            survivalStatusElement.classList.add('danger');
        }
    };

    const checkEmergencyAlerts = (cashAfterToday, daysUntilBroke) => {
        if (cashAfterToday < 200 || daysUntilBroke < 7) {
            emergencyActionsSection.style.display = 'block';
        } else {
            emergencyActionsSection.style.display = 'none';
        }
    };

    const generateWeeklyProjection = (cashAfterToday) => {
        const projections = [];
        let runningCash = cashAfterToday;
        const totalIngredientCosts = Object.values(foodTruckData.dailyCash.ingredientCosts).reduce((a, b) => a + b, 0);
        const dailyExpenses = (parseFloat(foodTruckData.dailyCash.fuelCosts) || 0) + totalIngredientCosts;
        const dailySales = (parseFloat(expectedSalesInput.value) || 0) * foodTruckData.dailyCash.weatherAdjustment;

        weeklyProjectionTable.innerHTML = '';
        const labels = [];
        const dataPoints = [];

        for (let i = 1; i <= 7; i++) {
            const date = new Date();
            date.setDate(date.getDate() + i);
            const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'short' });

            const isWeekend = date.getDay() === 0 || date.getDay() === 6;
            const adjustedSales = isWeekend ? dailySales * 1.3 : dailySales;

            runningCash = runningCash - dailyExpenses + adjustedSales;

            projections.push({
                date: dayOfWeek,
                expenses: dailyExpenses,
                sales: adjustedSales,
                balance: runningCash
            });

            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="py-2 text-center">${dayOfWeek}</td>
                <td class="py-2 text-center">$${adjustedSales.toFixed(2)}</td>
                <td class="py-2 text-center">$${dailyExpenses.toFixed(2)}</td>
                <td class="py-2 text-center font-bold ${runningCash > 200 ? 'text-green-500' : runningCash > 50 ? 'text-yellow-500' : 'text-red-500'}">$${runningCash.toFixed(2)}</td>
            `;
            weeklyProjectionTable.appendChild(row);
            labels.push(dayOfWeek);
            dataPoints.push(runningCash);
        }
        foodTruckData.weeklyProjections = projections;
        updateChart(labels, dataPoints);
    };

    const updateChart = (labels, data) => {
        const ctx = cashFlowChartCanvas.getContext('2d');
        if (chart) {
            chart.destroy();
        }
        chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Projected Cash Flow',
                    data: data,
                    borderColor: 'rgba(75, 192, 192, 1)',
                    backgroundColor: 'rgba(75, 192, 192, 0.2)',
                    fill: true,
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: false
                    }
                }
            }
        });
    };

    // --- EVENT LISTENERS & INITIALIZATION ---
    const setupEventListeners = () => {
        startingCashInput.addEventListener('input', (e) => {
            foodTruckData.dailyCash.startingCash = parseFloat(e.target.value) || 0;
            autoSave();
            calculateDailyCash();
        });

        todayLocationSelect.addEventListener('change', (e) => {
            const location = e.target.value;
            foodTruckData.dailyCash.todayLocation = location;
            foodTruckData.dailyCash.fuelCosts = foodTruckData.locations[location].fuelCost;
            fuelCostElement.textContent = `$${foodTruckData.dailyCash.fuelCosts}`;
            fetchWeather(location);
            autoSave();
            calculateDailyCash();
        });

        const ingredientIdToKeyMap = {
            'meat-cost': 'meat',
            'veg-cost': 'vegetables',
            'bread-cost': 'bread',
            'bev-cost': 'beverages',
            'condiments-cost': 'condiments'
        };

        ingredientCostInputs.forEach(input => {
            input.addEventListener('input', (e) => {
                const key = ingredientIdToKeyMap[e.target.id];
                if (key) {
                    foodTruckData.dailyCash.ingredientCosts[key] = parseFloat(e.target.value) || 0;
                    const totalIngredientCosts = Object.values(foodTruckData.dailyCash.ingredientCosts).reduce((a, b) => a + b, 0);
                    tomorrowIngredientsElement.textContent = `$${totalIngredientCosts.toFixed(2)}`;
                    autoSave();
                    calculateDailyCash();
                }
            });
        });

        expectedSalesInput.addEventListener('input', (e) => {
            foodTruckData.dailyCash.expectedSales = parseFloat(e.target.value) || 0;
            autoSave();
            calculateDailyCash();
        });

        tomorrowLocationSelect.addEventListener('change', (e) => {
            const location = e.target.value;
            const fuelCost = foodTruckData.locations[location].fuelCost;
            tomorrowFuelElement.textContent = `$${fuelCost}`;
        });

        skipLocationBtn.addEventListener('click', () => {
            foodTruckData.dailyCash.fuelCosts = 0;
            fuelCostElement.textContent = '$0';
            calculateDailyCash();
        });

        reduceMenuBtn.addEventListener('click', () => {
            Object.keys(foodTruckData.dailyCash.ingredientCosts).forEach(key => {
                foodTruckData.dailyCash.ingredientCosts[key] *= 0.7;
                document.getElementById(`${key}-cost`).value = foodTruckData.dailyCash.ingredientCosts[key].toFixed(2);
            });
            const totalIngredientCosts = Object.values(foodTruckData.dailyCash.ingredientCosts).reduce((a, b) => a + b, 0);
            tomorrowIngredientsElement.textContent = `$${totalIngredientCosts.toFixed(2)}`;
            calculateDailyCash();
        });
    };

    const populateLocations = () => {
        const locations = Object.keys(foodTruckData.locations);
        locations.forEach(location => {
            const option1 = document.createElement('option');
            option1.value = location;
            option1.textContent = location.charAt(0).toUpperCase() + location.slice(1);
            todayLocationSelect.appendChild(option1);

            const option2 = document.createElement('option');
            option2.value = location;
            option2.textContent = location.charAt(0).toUpperCase() + location.slice(1);
            tomorrowLocationSelect.appendChild(option2);
        });
    };

    const autoSave = () => {
        localStorage.setItem('foodTruckData', JSON.stringify(foodTruckData));
    };

    const loadSavedData = () => {
        const savedData = localStorage.getItem('foodTruckData');
        if (savedData) {
            const parsedData = JSON.parse(savedData);
            Object.assign(foodTruckData, parsedData);

            startingCashInput.value = foodTruckData.dailyCash.startingCash;
            todayLocationSelect.value = foodTruckData.dailyCash.todayLocation;
            fuelCostElement.textContent = `$${foodTruckData.dailyCash.fuelCosts}`;
            Object.keys(foodTruckData.dailyCash.ingredientCosts).forEach(key => {
                document.getElementById(`${key}-cost`).value = foodTruckData.dailyCash.ingredientCosts[key];
            });
            expectedSalesInput.value = foodTruckData.dailyCash.expectedSales;

            const totalIngredientCosts = Object.values(foodTruckData.dailyCash.ingredientCosts).reduce((a, b) => a + b, 0);
            tomorrowIngredientsElement.textContent = `$${totalIngredientCosts.toFixed(2)}`;
        }
    };

    const init = () => {
        updateDateTime();
        setInterval(updateDateTime, 1000);
        populateLocations();
        loadSavedData();
        setupEventListeners();
        calculateDailyCash();
    };

    init();
});

// PWA Service Worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js').then(registration => {
            console.log('ServiceWorker registration successful with scope: ', registration.scope);
        }, err => {
            console.log('ServiceWorker registration failed: ', err);
        });
    });
}
