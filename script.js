// script.js
class DexNav {
    constructor() {
        this.pokemons = [];
        this.filteredPokemons = [];
        this.displayedPokemons = [];
        this.currentFilter = 'all';
        this.currentSort = 'id';
        this.favorites = new Set();
        this.limit = 20;
        this.offset = 0;
        this.isLoading = false;
        this.allPokemonsList = [];

        this.initializeApp();
    }

    async initializeApp() {
        await this.loadAllPokemonsList();
        this.setupEventListeners();
        await this.loadPokemons();
        this.loadFavorites();
    }

    async loadAllPokemonsList() {
        try {
            const response = await fetch('https://pokeapi.co/api/v2/pokemon?limit=1000');
            const data = await response.json();
            this.allPokemonsList = data.results;
        } catch (error) {
            console.error('Erro ao carregar lista de Pokémons:', error);
        }
    }

    setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        const searchBtn = document.getElementById('searchBtn');
        
        searchInput.addEventListener('input', (e) => {
            this.handleSearch(e.target.value);
        });
        
        searchBtn.addEventListener('click', () => {
            this.handleSearch(searchInput.value);
        });

        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch(searchInput.value);
            }
        });

        // Filters
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.handleFilter(e.target.dataset.filter);
            });
        });

        // Sort
        const sortSelect = document.getElementById('sortSelect');
        sortSelect.addEventListener('change', (e) => {
            this.handleSort(e.target.value);
        });

        // Load more
        const loadMoreBtn = document.getElementById('loadMoreBtn');
        loadMoreBtn.addEventListener('click', () => {
            this.loadMorePokemons();
        });

        // Favorites
        const favoritesBtn = document.getElementById('favoritesBtn');
        favoritesBtn.addEventListener('click', () => {
            this.showFavorites();
        });

        // Modal
        const modal = document.getElementById('pokemonModal');
        const closeModal = document.getElementById('closeModal');
        
        closeModal.addEventListener('click', () => {
            this.closeModal();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });

        // Dark mode
        const darkModeBtn = document.getElementById('darkModeBtn');
        darkModeBtn.addEventListener('click', () => {
            this.toggleDarkMode();
        });
    }

    async loadPokemons() {
        this.showLoading();
        
        try {
            // Carrega os primeiros Pokémons
            const response = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${this.limit}&offset=${this.offset}`);
            const data = await response.json();
            
            const pokemonDetails = await Promise.all(
                data.results.map(pokemon => this.fetchPokemonDetails(pokemon.url))
            );
            
            this.pokemons = [...this.pokemons, ...pokemonDetails];
            this.filteredPokemons = [...this.pokemons];
            
            this.applyFiltersAndSort();
            this.renderPokemons();
            this.hideLoading();
            
            // Mostra o botão "Carregar Mais" se houver mais Pokémons
            if (data.results.length === this.limit) {
                document.getElementById('loadMoreBtn').style.display = 'block';
            }
            
            this.offset += this.limit;
            
        } catch (error) {
            console.error('Erro ao carregar Pokémons:', error);
            this.hideLoading();
            this.showError('Erro ao carregar Pokémons. Tente novamente.');
        }
    }

    async fetchPokemonDetails(url) {
        try {
            const response = await fetch(url);
            const data = await response.json();
            
            return {
                id: data.id,
                name: data.name,
                types: data.types.map(typeInfo => typeInfo.type.name),
                image: data.sprites.other['official-artwork'].front_default || data.sprites.front_default,
                stats: data.stats.reduce((acc, stat) => {
                    acc[stat.stat.name] = stat.base_stat;
                    return acc;
                }, {}),
                height: data.height / 10, // Convert to meters
                weight: data.weight / 10, // Convert to kg
                abilities: data.abilities.map(abilityInfo => abilityInfo.ability.name)
            };
        } catch (error) {
            console.error('Erro ao carregar detalhes do Pokémon:', error);
            return null;
        }
    }

    async loadMorePokemons() {
        if (this.isLoading) return;
        
        this.isLoading = true;
        const loadMoreBtn = document.getElementById('loadMoreBtn');
        loadMoreBtn.textContent = 'Carregando...';
        loadMoreBtn.disabled = true;
        
        await this.loadPokemons();
        
        this.isLoading = false;
        loadMoreBtn.textContent = 'Carregar Mais Pokémons';
        loadMoreBtn.disabled = false;
    }

    handleSearch(searchTerm) {
        if (searchTerm.length === 0) {
            this.filteredPokemons = [...this.pokemons];
            this.applyFiltersAndSort();
            this.renderPokemons();
            return;
        }

        const term = searchTerm.toLowerCase();
        this.filteredPokemons = this.pokemons.filter(pokemon => 
            pokemon.name.toLowerCase().includes(term) || 
            pokemon.id.toString().includes(term)
        );

        this.applyFiltersAndSort();
        this.renderPokemons();
    }

    handleFilter(filter) {
        // Update active filter button
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        
        this.currentFilter = filter;
        this.applyFiltersAndSort();
        this.renderPokemons();
    }

    handleSort(sortBy) {
        this.currentSort = sortBy;
        this.applyFiltersAndSort();
        this.renderPokemons();
    }

    applyFiltersAndSort() {
        let filtered = [...this.pokemons];

        // Apply type filter
        if (this.currentFilter !== 'all') {
            filtered = filtered.filter(pokemon => 
                pokemon.types.includes(this.currentFilter)
            );
        }

        // Apply search filter if there's a search term
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        if (searchTerm) {
            filtered = filtered.filter(pokemon => 
                pokemon.name.toLowerCase().includes(searchTerm) || 
                pokemon.id.toString().includes(searchTerm)
            );
        }

        // Apply sorting
        filtered.sort((a, b) => {
            switch (this.currentSort) {
                case 'name':
                    return a.name.localeCompare(b.name);
                case 'hp':
                    return b.stats.hp - a.stats.hp;
                case 'attack':
                    return b.stats.attack - a.stats.attack;
                case 'id':
                default:
                    return a.id - b.id;
            }
        });

        this.filteredPokemons = filtered;
    }

    renderPokemons() {
        const grid = document.getElementById('pokemonGrid');
        
        if (this.filteredPokemons.length === 0) {
            grid.innerHTML = `
                <div class="no-results">
                    <h3>Nenhum Pokémon encontrado</h3>
                    <p>Tente ajustar seus filtros ou termos de pesquisa.</p>
                </div>
            `;
            document.getElementById('loadMoreBtn').style.display = 'none';
            return;
        }

        grid.innerHTML = this.filteredPokemons.map(pokemon => this.createPokemonCard(pokemon)).join('');
        
        // Update load more button visibility
        const loadMoreBtn = document.getElementById('loadMoreBtn');
        if (this.filteredPokemons.length < this.pokemons.length || this.currentFilter !== 'all') {
            loadMoreBtn.style.display = 'none';
        } else {
            loadMoreBtn.style.display = 'block';
        }
    }

    createPokemonCard(pokemon) {
        const isFavorited = this.favorites.has(pokemon.id);
        
        return `
            <div class="pokemon-card" data-id="${pokemon.id}" onclick="dexNav.showPokemonDetails(${pokemon.id})">
                <button class="favorite-btn ${isFavorited ? 'favorited' : ''}" 
                        onclick="event.stopPropagation(); dexNav.toggleFavorite(${pokemon.id})">
                    ${isFavorited ? '❤️' : '🤍'}
                </button>
                
                <div class="pokemon-header">
                    <span class="pokemon-id">#${pokemon.id.toString().padStart(3, '0')}</span>
                </div>
                
                <div class="pokemon-image-container">
                    <img src="${pokemon.image}" alt="${pokemon.name}" class="pokemon-image" 
                         onerror="this.src='https://via.placeholder.com/120x120/374151/FFFFFF?text=?'">
                </div>
                
                <h3 class="pokemon-name">${pokemon.name}</h3>
                
                <div class="pokemon-types">
                    ${pokemon.types.map(type => `
                        <span class="type-badge type-${type}">${type}</span>
                    `).join('')}
                </div>
                
                <div class="pokemon-stats">
                    <div class="stat-item">
                        <span class="stat-name">HP</span>
                        <span class="stat-value">${pokemon.stats.hp}</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-name">Ataque</span>
                        <span class="stat-value">${pokemon.stats.attack}</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-name">Defesa</span>
                        <span class="stat-value">${pokemon.stats.defense}</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-name">Veloc.</span>
                        <span class="stat-value">${pokemon.stats.speed}</span>
                    </div>
                </div>
            </div>
        `;
    }

    async showPokemonDetails(pokemonId) {
        const pokemon = this.pokemons.find(p => p.id === pokemonId);
        if (!pokemon) return;

        const modalBody = document.getElementById('modalBody');
        const isFavorited = this.favorites.has(pokemonId);

        modalBody.innerHTML = `
            <div class="pokemon-details">
                <div class="details-header">
                    <div class="details-id">#${pokemon.id.toString().padStart(3, '0')}</div>
                    <button class="favorite-btn ${isFavorited ? 'favorited' : ''}" 
                            onclick="dexNav.toggleFavorite(${pokemon.id})">
                        ${isFavorited ? '❤️' : '🤍'}
                    </button>
                </div>
                
                <div class="details-image-container">
                    <img src="${pokemon.image}" alt="${pokemon.name}" class="details-image"
                         onerror="this.src='https://via.placeholder.com/200x200/374151/FFFFFF?text=?'">
                </div>
                
                <h2 class="details-name">${pokemon.name}</h2>
                
                <div class="details-types">
                    ${pokemon.types.map(type => `
                        <span class="type-badge type-${type}">${type}</span>
                    `).join('')}
                </div>
                
                <div class="details-info">
                    <div class="info-item">
                        <span class="info-label">Altura</span>
                        <span class="info-value">${pokemon.height}m</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Peso</span>
                        <span class="info-value">${pokemon.weight}kg</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Habilidades</span>
                        <span class="info-value">${pokemon.abilities.join(', ')}</span>
                    </div>
                </div>
                
                <div class="details-stats">
                    <h3>Estatísticas</h3>
                    ${Object.entries(pokemon.stats).map(([stat, value]) => `
                        <div class="stat-bar-container">
                            <div class="stat-bar-label">
                                <span>${this.getStatName(stat)}</span>
                                <span>${value}</span>
                            </div>
                            <div class="stat-bar">
                                <div class="stat-bar-fill" style="width: ${(value / 255) * 100}%"></div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        document.getElementById('pokemonModal').style.display = 'block';
    }

    getStatName(statKey) {
        const statNames = {
            'hp': 'HP',
            'attack': 'Ataque',
            'defense': 'Defesa',
            'special-attack': 'Ataque Esp.',
            'special-defense': 'Defesa Esp.',
            'speed': 'Velocidade'
        };
        return statNames[statKey] || statKey;
    }

    closeModal() {
        document.getElementById('pokemonModal').style.display = 'none';
    }

    toggleFavorite(pokemonId) {
        if (this.favorites.has(pokemonId)) {
            this.favorites.delete(pokemonId);
        } else {
            this.favorites.add(pokemonId);
        }
        
        this.saveFavorites();
        this.renderPokemons();
        
        // Atualiza o modal se estiver aberto
        const modal = document.getElementById('pokemonModal');
        if (modal.style.display === 'block') {
            const currentPokemonId = this.pokemons.find(p => 
                document.querySelector('.details-name').textContent === p.name
            )?.id;
            if (currentPokemonId === pokemonId) {
                this.showPokemonDetails(pokemonId);
            }
        }
    }

    showFavorites() {
        if (this.favorites.size === 0) {
            this.filteredPokemons = [];
            this.renderPokemons();
            document.getElementById('pokemonGrid').innerHTML = `
                <div class="no-favorites">
                    <h3>Nenhum Pokémon favoritado</h3>
                    <p>Clique no coração nos cards para adicionar aos favoritos!</p>
                </div>
            `;
            return;
        }

        this.filteredPokemons = this.pokemons.filter(pokemon => 
            this.favorites.has(pokemon.id)
        );
        this.renderPokemons();
    }

    saveFavorites() {
        localStorage.setItem('dexNavFavorites', JSON.stringify([...this.favorites]));
    }

    loadFavorites() {
        const saved = localStorage.getItem('dexNavFavorites');
        if (saved) {
            this.favorites = new Set(JSON.parse(saved));
        }
    }

    showLoading() {
        document.getElementById('loading').style.display = 'block';
    }

    hideLoading() {
        document.getElementById('loading').style.display = 'none';
    }

    showError(message) {
        const grid = document.getElementById('pokemonGrid');
        grid.innerHTML = `
            <div class="error-message">
                <p>${message}</p>
            </div>
        `;
    }

    toggleDarkMode() {
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
    }
}

// Inicializa a aplicação quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    window.dexNav = new DexNav();
    
    // Carrega modo escuro se estava ativo
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
    }
});

// Adiciona CSS para os detalhes do modal
const style = document.createElement('style');
style.textContent = `
    .pokemon-details {
        text-align: center;
    }
    
    .details-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
    }
    
    .details-id {
        background: rgba(255, 255, 255, 0.2);
        color: rgba(255, 255, 255, 0.9);
        padding: 0.5rem 1rem;
        border-radius: var(--radius-xl);
        font-weight: 600;
        backdrop-filter: blur(5px);
    }
    
    .details-image-container {
        margin-bottom: 1.5rem;
    }
    
    .details-image {
        width: 200px;
        height: 200px;
        object-fit: contain;
        filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.3));
    }
    
    .details-name {
        font-size: 2rem;
        font-weight: 700;
        color: white;
        margin-bottom: 1rem;
        text-transform: capitalize;
    }
    
    .details-types {
        display: flex;
        gap: 0.5rem;
        justify-content: center;
        margin-bottom: 2rem;
    }
    
    .details-info {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 1rem;
        margin-bottom: 2rem;
        background: rgba(255, 255, 255, 0.1);
        padding: 1.5rem;
        border-radius: var(--radius-xl);
        backdrop-filter: blur(10px);
    }
    
    .info-item {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
    
    .info-label {
        color: rgba(255, 255, 255, 0.8);
        font-size: 0.9rem;
        font-weight: 500;
    }
    
    .info-value {
        color: white;
        font-weight: 600;
        text-transform: capitalize;
    }
    
    .details-stats {
        text-align: left;
    }
    
    .details-stats h3 {
        color: white;
        margin-bottom: 1rem;
        text-align: center;
        font-size: 1.3rem;
    }
`;
document.head.appendChild(style);