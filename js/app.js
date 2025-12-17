const state = {
    currentPokemon: null,
    attempts: 3,
    team: JSON.parse(localStorage.getItem('pwa-pokecatch-team')) || [],
    favorites: JSON.parse(localStorage.getItem('pwa-pokecatch-favs')) || [],
    pokedex: JSON.parse(localStorage.getItem('pwa-pokecatch-pokedex')) || [],
    stats: JSON.parse(localStorage.getItem('pwa-pokecatch-stats')) || { encounters: 0, captures: 0 },
    shinyChance: 512,
    captureChance: 0.15
};

const catchBtn = document.getElementById('catch-btn');
const fleeBtn = document.getElementById('flee-btn');
const pokemonCard = document.getElementById('pokemon-card');
const teamList = document.getElementById('team-list');
const teamCount = document.querySelector('#team-zone h2');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const togglePokedexBtn = document.getElementById('toggle-pokedex');
const pokedexList = document.getElementById('pokedex-list');

const notify = (title, body) => {
    if (Notification.permission === 'granted') {
        new Notification(title, { body, icon: 'https://pokeapi.co/static/pokeapi_256.32709971.png' });
    }
};

if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
    Notification.requestPermission();
}

const initDarkMode = () => {
    const savedTheme = localStorage.getItem('pwa-pokecatch-theme');
    if (savedTheme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        darkModeToggle.textContent = '☀️';
    }
    
    darkModeToggle.addEventListener('click', () => {
        const currentTheme = document.body.getAttribute('data-theme');
        if (currentTheme === 'dark') {
            document.body.removeAttribute('data-theme');
            localStorage.setItem('pwa-pokecatch-theme', 'light');
            darkModeToggle.textContent = '🌙';
        } else {
            document.body.setAttribute('data-theme', 'dark');
            localStorage.setItem('pwa-pokecatch-theme', 'dark');
            darkModeToggle.textContent = '☀️';
        }
    });
};

const getRandomId = () => Math.floor(Math.random() * 151) + 1;
const isShiny = () => Math.floor(Math.random() * state.shinyChance) === 0;

async function fetchPokemon() {
    pokemonCard.innerHTML = '<p>Recherche d\'un Pokémon...</p>';
    catchBtn.disabled = true;
    fleeBtn.disabled = true;

    const id = getRandomId();
    const shiny = isShiny();

    try {
        const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
        const data = await response.json();
        
        state.currentPokemon = {
            id: data.id,
            uniqueId: Date.now(),
            name: data.name,
            types: data.types.map(t => t.type.name),
            sprite: shiny ? data.sprites.front_shiny : data.sprites.front_default,
            isShiny: shiny
        };
        
        state.stats.encounters++;
        saveStats();

        if (shiny) {
            alert("Shine bright like a diamond!");
            notify('Shiny Détecté', 'Shine bright like a diamond!');
        }

        state.attempts = 3;
        renderCard();
        
        catchBtn.disabled = false;
        fleeBtn.disabled = false;
        updateButtons();
        
    } catch (error) {
        console.error('Error fetching Pokémon:', error);
        pokemonCard.innerHTML = '<p>Erreur de connexion. Réessayez.</p>';
    }
}

const renderCard = () => {
    const p = state.currentPokemon;
    const typeColor = `var(--pokecatch-color-${p.types[0]})`;
    const isFav = state.favorites.includes(p.id);
    
    pokemonCard.className = `card ${p.isShiny ? 'shiny' : ''}`;
    pokemonCard.style.borderColor = typeColor;
    
    pokemonCard.innerHTML = `
        <button class="fav-btn" onclick="toggleFav(${p.id})">${isFav ? '⭐' : '☆'}</button>
        <h3>${p.isShiny ? '✨ ' : ''}${p.name.toUpperCase()}</h3>
        <img src="${p.sprite}" alt="${p.name}" style="width: 150px; height: 150px;">
        <div class="types">
            ${p.types.map(t => `<span class="type-badge" style="background: var(--pokecatch-color-${t})">${t}</span>`).join(' ')}
        </div>
        <p class="stats-text">${state.stats.captures} capturés sur ${state.stats.encounters} rencontres</p>
    `;
};

const toggleFav = (id) => {
    const index = state.favorites.indexOf(id);
    if (index > -1) {
        state.favorites.splice(index, 1);
    } else {
        state.favorites.push(id);
    }
    localStorage.setItem('pwa-pokecatch-favs', JSON.stringify(state.favorites));
    renderCard();
    renderTeam();
};

const updateButtons = () => {
    catchBtn.textContent = `Lancer Pokéball (${state.attempts})`;
};

const tryCatch = () => {
    if (state.attempts <= 0) return;

    state.attempts--;
    updateButtons();

    pokemonCard.classList.add('shake');
    setTimeout(() => pokemonCard.classList.remove('shake'), 500);

    const success = Math.random() < state.captureChance;

    setTimeout(() => {
        if (success) {
            state.stats.captures++;
            if (!state.pokedex.includes(state.currentPokemon.id)) {
                state.pokedex.push(state.currentPokemon.id);
                localStorage.setItem('pwa-pokecatch-pokedex', JSON.stringify(state.pokedex));
            }
            saveStats();
            alert("It's a catch!");
            notify("Capture Réussie", "It's a catch!");
            addToTeam(state.currentPokemon);
            fetchPokemon();
        } else {
            if (state.attempts === 0) {
                alert(`Mince ! ${state.currentPokemon.name} a pris la fuite !`);
                fetchPokemon();
            } else {
                alert("Raté ! Essayez encore !");
            }
        }
    }, 600);
};

const addToTeam = (pokemon) => {
    if (state.team.length >= 6) {
        alert("Équipe pleine ! Libérez un Pokémon d'abord.");
        return;
    }
    state.team.push(pokemon);
    saveTeam();
    renderTeam();
};

const releasePokemon = (uniqueId) => {
    state.team = state.team.filter(p => p.uniqueId !== uniqueId);
    saveTeam();
    renderTeam();
};

const saveTeam = () => {
    localStorage.setItem('pwa-pokecatch-team', JSON.stringify(state.team));
};

const saveStats = () => {
    localStorage.setItem('pwa-pokecatch-stats', JSON.stringify(state.stats));
};

const renderTeam = () => {
    teamCount.textContent = `Mon Équipe (${state.team.length}/6)`;
    teamList.innerHTML = state.team.map(p => {
        const isFav = state.favorites.includes(p.id);
        return `
            <div class="team-member">
                ${isFav ? '<span class="mini-fav">⭐</span>' : ''}
                <img src="${p.sprite}" alt="${p.name}">
                <p>${p.name}</p>
                <button class="release-btn" onclick="releasePokemon(${p.uniqueId})">×</button>
            </div>
        `;
    }).join('');
};

const renderPokedex = () => {
    pokedexList.innerHTML = '';
    for (let i = 1; i <= 151; i++) {
        const captured = state.pokedex.includes(i);
        const div = document.createElement('div');
        div.className = `pokedex-item ${captured ? 'captured' : 'unknown'}`;
        div.innerHTML = `
            <span>#${i.toString().padStart(3, '0')}</span>
            ${captured ? `<img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${i}.png" alt="???">` : '<div class="placeholder">?</div>'}
        `;
        pokedexList.appendChild(div);
    }
};

togglePokedexBtn.addEventListener('click', () => {
    pokedexList.classList.toggle('hidden');
    if (!pokedexList.classList.contains('hidden')) {
        renderPokedex();
        togglePokedexBtn.textContent = 'Masquer le Pokédex';
    } else {
        togglePokedexBtn.textContent = 'Afficher le Pokédex Global';
    }
});

initDarkMode();
renderTeam();
fetchPokemon();

fleeBtn.addEventListener('click', fetchPokemon);
catchBtn.addEventListener('click', tryCatch);
