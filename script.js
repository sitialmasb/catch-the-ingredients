const gameArea = document.getElementById('gameArea');
const player = document.getElementById('player');
const scoreDisplay = document.getElementById('score');
const livesDisplay = document.getElementById('lives');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreDisplay = document.getElementById('finalScore');
const restartButton = document.getElementById('restartButton');
const startScreen = document.getElementById('startScreen');
const startButton = document.getElementById('startButton');
const currentRecipeNameDisplay = document.getElementById('currentRecipeName');
const ingredientsListDisplay = document.getElementById('ingredientsList');
const mealCompleteScreen = document.getElementById('mealCompleteScreen');
const nextLevelButton = document.getElementById('nextLevelButton');
const finalMealVisual = document.getElementById('finalMealVisual');

let GAME_WIDTH, GAME_HEIGHT, PLAYER_WIDTH, PLAYER_HEIGHT;
let playerScore = 0, playerLives = 3, playerX;
let fallingObjects = [], gameInterval, objectCreationInterval;
let fallSpeed = 2, gameActive = false, currentRecipeIndex = 0;
let currentRecipe = null, collectedIngredients = {};

const recipes = [
    { name: "Red Spicy Noodle", ingredients: { "Noodle": { count: 1, color: "#ffc107" }, "Broth": { count: 1, color: "#a0522d" }, "Chili": { count: 1, color: "#dc3545" } } },
    { name: "Green Meatball Noodle", ingredients: { "Noodle": { count: 1, color: "#ffc107" }, "Meatball": { count: 2, color: "#6c757d" }, "Greens": { count: 1, color: "#28a745" } } },
    { name: "Special Egg Noodle", ingredients: { "Noodle": { count: 1, color: "#ffc107" }, "Egg": { count: 1, color: "#f8f9fa" }, "Broth": { count: 1, color: "#a0522d" } } }
];

const OBJECT_TYPES = [
    { name: "Noodle", cssClass: "object-noodle" },
    { name: "Broth", cssClass: "object-broth" },
    { name: "Chili", cssClass: "object-chili" },
    { name: "Egg", cssClass: "object-egg" },
    { name: "Meatball", cssClass: "object-meatball" },
    { name: "Greens", cssClass: "object-greens" }
];

function updateDimensions() {
    GAME_WIDTH = gameArea.offsetWidth;
    GAME_HEIGHT = gameArea.offsetHeight;
    PLAYER_WIDTH = player.offsetWidth;
    PLAYER_HEIGHT = player.offsetHeight;
    playerX = (GAME_WIDTH - PLAYER_WIDTH) / 2;
    player.style.left = playerX + 'px';
}

function initializeGame(resetProgress = false) {
    updateDimensions();
    if (resetProgress) {
        playerScore = 0;
        playerLives = 3;
        currentRecipeIndex = 0;
    }
    scoreDisplay.textContent = playerScore;
    livesDisplay.textContent = playerLives;
    fallingObjects.forEach(obj => obj.element.remove());
    fallingObjects = [];
    fallSpeed = 2;
    gameActive = true;
    gameOverScreen.style.display = 'none';
    startScreen.style.display = 'none';
    mealCompleteScreen.style.display = 'none';
    loadRecipe();
    startGameLoop();
    startObjectCreation();
}

function loadRecipe() {
    if (currentRecipeIndex >= recipes.length) {
        endGame(true);
        return;
    }
    currentRecipe = recipes[currentRecipeIndex];
    collectedIngredients = {};
    currentRecipeNameDisplay.textContent = currentRecipe.name;
    ingredientsListDisplay.innerHTML = '';
    for (const ingName in currentRecipe.ingredients) {
        collectedIngredients[ingName] = 0;
        const listItem = document.createElement('li');
        listItem.id = `ingredient-${ingName}`;
        listItem.textContent = `${ingName} (0/${currentRecipe.ingredients[ingName].count})`;
        ingredientsListDisplay.appendChild(listItem);
    }
}

function updateIngredientDisplay(name) {
    const item = document.getElementById(`ingredient-${name}`);
    if (item) {
        const req = currentRecipe.ingredients[name].count;
        item.textContent = `${name} (${collectedIngredients[name]}/${req})`;
        if (collectedIngredients[name] >= req) item.classList.add('collected');
    }
}

function updatePlayerPosition(clientX) {
    if (!gameActive) return;
    const rect = gameArea.getBoundingClientRect();
    let x = clientX - rect.left - (PLAYER_WIDTH / 2);
    x = Math.max(0, Math.min(GAME_WIDTH - PLAYER_WIDTH, x));
    player.style.left = x + 'px';
    playerX = x;
}

gameArea.addEventListener('mousemove', (e) => updatePlayerPosition(e.clientX));
gameArea.addEventListener('touchmove', (e) => {
    e.preventDefault();
    updatePlayerPosition(e.touches[0].clientX);
}, { passive: false });

function createFallingObject() {
    if (!gameActive) return;
    const obj = document.createElement('div');
    const required = Object.keys(currentRecipe.ingredients).filter(name => collectedIngredients[name] < currentRecipe.ingredients[name].count);
    
    let type;
    if (required.length > 0 && Math.random() < 0.7) {
        type = OBJECT_TYPES.find(o => o.name === required[Math.floor(Math.random() * required.length)]);
    } else {
        type = OBJECT_TYPES[Math.floor(Math.random() * OBJECT_TYPES.length)];
    }

    obj.classList.add('falling-object', type.cssClass);
    obj.textContent = type.name;
    obj.style.left = Math.random() * (GAME_WIDTH - 30) + 'px';
    obj.style.top = '0px';
    gameArea.appendChild(obj);

    fallingObjects.push({ element: obj, y: 0, x: parseInt(obj.style.left), speed: fallSpeed + Math.random(), type: type.name });
    if (fallSpeed < 8) fallSpeed += 0.05;
}

function updateGame() {
    if (!gameActive) return;
    for (let i = fallingObjects.length - 1; i >= 0; i--) {
        const obj = fallingObjects[i];
        obj.y += obj.speed;
        obj.element.style.top = obj.y + 'px';

        const pTop = player.offsetTop, pLeft = playerX, pRight = pLeft + PLAYER_WIDTH;
        if (obj.y + 30 >= pTop && obj.x + 30 >= pLeft && obj.x <= pRight) {
            if (currentRecipe.ingredients[obj.type] && collectedIngredients[obj.type] < currentRecipe.ingredients[obj.type].count) {
                collectedIngredients[obj.type]++;
                playerScore += 10;
                updateIngredientDisplay(obj.type);
                if (Object.keys(currentRecipe.ingredients).every(n => collectedIngredients[n] >= currentRecipe.ingredients[n].count)) {
                    playerScore += 50;
                    displayMealComplete();
                }
            } else {
                playerLives--;
            }
            scoreDisplay.textContent = playerScore;
            livesDisplay.textContent = playerLives;
            obj.element.remove();
            fallingObjects.splice(i, 1);
            if (playerLives <= 0) endGame();
        } else if (obj.y > GAME_HEIGHT) {
            if (currentRecipe.ingredients[obj.type] && collectedIngredients[obj.type] < currentRecipe.ingredients[obj.type].count) {
                playerLives--;
                livesDisplay.textContent = playerLives;
                if (playerLives <= 0) endGame();
            }
            obj.element.remove();
            fallingObjects.splice(i, 1);
        }
    }
}

function displayMealComplete() {
    gameActive = false;
    clearInterval(gameInterval);
    clearInterval(objectCreationInterval);
    mealCompleteScreen.style.display = 'flex';
    finalMealVisual.innerHTML = '';
    Object.keys(currentRecipe.ingredients).forEach((ing, index) => {
        const layer = document.createElement('div');
        layer.classList.add('meal-color-layer');
        layer.style.backgroundColor = currentRecipe.ingredients[ing].color;
        layer.style.bottom = (index * 20) + 'px';
        finalMealVisual.appendChild(layer);
    });
}

function startGameLoop() { gameInterval = setInterval(updateGame, 1000 / 60); }
function startObjectCreation() { objectCreationInterval = setInterval(createFallingObject, 1000); }

function endGame(success = false) {
    gameActive = false;
    clearInterval(gameInterval);
    clearInterval(objectCreationInterval);
    gameOverScreen.style.display = 'flex';
    gameOverScreen.querySelector('h2').textContent = success ? 'YOU WIN!' : 'GAME OVER!';
    finalScoreDisplay.textContent = playerScore;
}

startButton.addEventListener('click', () => initializeGame(true));
restartButton.addEventListener('click', () => initializeGame(true));
nextLevelButton.addEventListener('click', () => { currentRecipeIndex++; initializeGame(false); });

updateDimensions();