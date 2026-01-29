// --- GLOBAL STORAGE ---
let allRecipes = []; 

// --- SELECTORS ---
const addRecipeModal = document.getElementById('addRecipeModal');
const viewRecipeModal = document.getElementById('viewRecipeModal');
const editRecipeModal = document.getElementById('editRecipeModal'); // Ensure you have this in HTML
const recipeContainer = document.getElementById('recipe-div-container'); 
const closeViewBtn = document.getElementById('closeViewModalBtn');
const addRecipeForm = document.getElementById('addRecipeForm');
const editRecipeForm = document.getElementById('editRecipeForm'); // Ensure you have this in HTML

// --- MODAL CONTROLS (OPEN/CLOSE) ---

// Open Add Modal
document.getElementById('addRecipe').addEventListener('click', () => {
    addRecipeModal.classList.remove('hidden');
});

// Close Add Modal
document.getElementById('closeModalBtn').addEventListener('click', () => {
    addRecipeModal.classList.add('hidden');
});

// Close View Modal
closeViewBtn.addEventListener('click', () => {
    viewRecipeModal.classList.add('hidden');
});
viewRecipeModal.addEventListener('click', (e) => {
    if (e.target === viewRecipeModal) viewRecipeModal.classList.add('hidden');
});

// Close Edit Modal (Add this ID to your HTML close button if needed)
document.getElementById('closeEditModalBtn')?.addEventListener('click', () => {
    editRecipeModal.classList.add('hidden');
});

// Delete Recipe Button
document.getElementById('deleteRecipeBtn')?.addEventListener('click', async () => {
    const id = editRecipeForm.dataset.id;
    
    if (confirm('Are you sure you want to delete this recipe?')) {
        try {
            const res = await fetch(`http://localhost:3000/recipes/${id}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' }
            });
            
            if (res.ok) {
                editRecipeModal.classList.add('hidden');
                tempIngredients = [];
                loadRecipes();
            }
        } catch (err) {
            console.error('Delete error:', err);
        }
    }
});


// --- MAIN EVENT LISTENER (View & Edit Delegation) ---
recipeContainer.addEventListener('click', (e) => {
    // 1. Hanapin ang card at buttons
    const card = e.target.closest('.recipe-div');
    const editBtn = e.target.closest('button[id^="editRecipe"]'); 
    const deleteBtn = e.target.closest('.delete-recipe-btn'); 

    if (!card) return; // Stop kung sa gilid lang naclick

    // 2. Kunin ang ID
    const recipeId = card.dataset.id;
    
    // 3. Hanapin sa Global Storage
    const selectedRecipe = allRecipes.find(r => r.id == recipeId);

    if (!selectedRecipe) return;

    // --- SCENARIO A: EDIT BUTTON CLICKED ---
    if (editBtn) {
        e.stopPropagation(); // Pigilan bumukas ang View Modal
        console.log("Editing:", selectedRecipe.name);
        
        populateEditModal(selectedRecipe); // Fill the form
        editRecipeModal.classList.remove('hidden'); // Open Modal
        return; 
    }

    // --- SCENARIO B: VIEW CARD CLICKED ---
    if (!deleteBtn) {
        console.log("Viewing:", selectedRecipe.name);
        populateViewModal(selectedRecipe); 
        viewRecipeModal.classList.remove('hidden');
    }
});


// Helper function to get image as base64
function getImageBase64(fileInputId) {
    return new Promise((resolve) => {
        const fileInput = document.getElementById(fileInputId);
        if (!fileInput || !fileInput.files || !fileInput.files[0]) {
            resolve("");
            return;
        }
        
        const file = fileInput.files[0];
        const reader = new FileReader();
        reader.onload = (e) => {
            resolve(e.target.result); // Base64 data URL
        };
        reader.readAsDataURL(file);
    });
}

// --- SAVE RECIPE (POST Request) ---
addRecipeForm.addEventListener('submit', async function(event) {
    event.preventDefault(); 

    // Get image as base64
    const imgsrc = await getImageBase64('imageInput');

    // 1. Get Tags
    const checkedBoxes = document.querySelectorAll('#tag-dropdown-menu input[type="checkbox"]:checked');
    const selectedTags = Array.from(checkedBoxes).map(checkbox => {
        return checkbox.nextElementSibling.innerText.trim();
    });

    // Gather data
    const newRecipe = {
        name: document.getElementById('recipeName').value,
        type: document.getElementById('typeSelect').value,
        instructions: document.getElementById('recipeInstructions').value,
        tags: selectedTags,
        ingredients: tempIngredients,
        imgsrc: imgsrc
    };

    fetch('http://localhost:3000/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRecipe)
    })
    .then(res => res.json())
    .then(() => {
        addRecipeModal.classList.add('hidden');
        addRecipeForm.reset();
        tempIngredients = [];
        updateIngredientListUI();
        loadRecipes(); // Refresh list
    })
    .catch(err => console.error(err));
});


// --- EDIT RECIPE (PUT Request) ---
if (editRecipeForm) {
    editRecipeForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = editRecipeForm.dataset.id;
        console.log("Edit ID:", id);
        
        // Only get new image if user selected one, otherwise send empty string
        let imgsrc = "";
        const editImageInput = document.getElementById('editImageInput');
        if (editImageInput && editImageInput.files && editImageInput.files[0]) {
            imgsrc = await getImageBase64('editImageInput');
        }
        
        // Get Tags from EDIT form's tag dropdown
        const checkedBoxes = document.querySelectorAll('#editTag-dropdown-menu input[type="checkbox"]:checked');
        const selectedTags = Array.from(checkedBoxes).map(checkbox => {
            return checkbox.nextElementSibling.innerText.trim();
        });

        const updatedRecipe = {
            name: document.getElementById('editRecipeName').value,
            type: document.getElementById('editTypeSelect').value,
            instructions: document.getElementById('editInstructions').value,
            ingredients: tempIngredients,
            tags: selectedTags,
            imgsrc: imgsrc
        };

        console.log("Sending update:", updatedRecipe);

        fetch(`http://localhost:3000/recipes/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedRecipe)
        })
        .then(res => res.json())
        .then(data => {
            console.log("Update success:", data);
            editRecipeModal.classList.add('hidden');
            tempIngredients = [];
            loadRecipes();
        })
        .catch(err => console.error("Update error:", err));
    });
}


// --- LOAD RECIPES (GET Request) ---
function loadRecipes() {
    const container = document.getElementById('recipe-div-container');
    
    fetch('http://localhost:3000/recipes')
        .then(response => response.json())
        .then(data => {
            console.log("Recipes fetched:", data); 

            allRecipes = data; // <--- SAVE DATA GLOBALLY
            
            // Build filter menu on first load
            if (document.getElementById('type-container').children.length === 1) {
                buildFilterMenu();
            }

            displayRecipes(data);
        })
        .catch(error => console.error('Error loading recipes:', error));
}

// Siguraduhin nasa taas to ng file
let tempIngredients = []; 

document.getElementById('addIngredientBtn').addEventListener('click', () => {
    const input = document.getElementById('ingredientInput');
    const value = input.value.trim(); // .trim() para bawal puro space lang

    if (value) { // Check kung may laman
        // 1. Add sa Array (Memory)
        tempIngredients.push(value);
        console.log("Current List:", tempIngredients);

        // 2. Ipakita sa Screen (UI)
        updateIngredientListUI();

        // 3. Clear input box
        input.value = '';
    }
});

// Function para gumawa ng HTML list items
// --- INGREDIENT LOGIC ---

// 1. Add Ingredient Listener
document.getElementById('addIngredientBtn').addEventListener('click', () => {
    const input = document.getElementById('ingredientInput');
    const value = input.value.trim();

    if (value) {
        tempIngredients.push(value);
        updateIngredientListUI();
        input.value = '';
        input.focus();
    }
});

// 2. Render Function (JUST RENDER, NO LISTENERS INSIDE)
function updateIngredientListUI() {
    // Update both add form and edit form ingredient lists
    const addUl = document.getElementById('ingredientList');
    const editUl = document.getElementById('editIngredientList');
    
    if (addUl) {
        addUl.innerHTML = ''; 
        tempIngredients.forEach((ingredient, index) => {
            const li = document.createElement('li');
            li.innerHTML = `
                <div class="flex justify-between items-center w-full">
                    <span>${ingredient}</span>
                    <button type="button" class="text-red-500 ml-2 delete-ingredient-btn" data-index="${index}">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            `;
            addUl.appendChild(li);
        });
    }
    
    if (editUl) {
        editUl.innerHTML = ''; 
        tempIngredients.forEach((ingredient, index) => {
            const li = document.createElement('li');
            li.innerHTML = `
                <div class="flex justify-between items-center w-full">
                    <span>${ingredient}</span>
                    <button type="button" class="text-red-500 ml-2 delete-ingredient-btn" data-index="${index}">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            `;
            editUl.appendChild(li);
        });
    }
}

// 3. Delete Listener (OUTSIDE, RUNS ONCE) - Works for both add and edit forms
document.addEventListener('click', function(e) {
    // Check if the clicked element is the button OR the icon inside it
    const btn = e.target.closest('.delete-ingredient-btn');
    
    if (btn) {
        const index = btn.dataset.index;
        tempIngredients.splice(index, 1); // Remove item
        updateIngredientListUI(); // Re-render both lists
    }
});

// 4. Add Ingredient Listener for EDIT FORM
if (document.getElementById('editAddIngredientBtn')) {
    document.getElementById('editAddIngredientBtn').addEventListener('click', () => {
        const input = document.getElementById('editIngredientInput');
        const value = input.value.trim();

        if (value) {
            tempIngredients.push(value);
            updateIngredientListUI();
            input.value = '';
            input.focus();
        }
    });
}

// --- SAVE RECIPE (POST Request) ---
// Note: This is handled by the main addRecipeForm submit listener at the top
// This section should be removed to avoid duplicate handlers


// --- HELPER FUNCTIONS ---

function checkRecipeCount() {
    const noRecipesMessage = document.getElementById('no-recipes-message');
    const count = document.querySelectorAll('.recipe-div').length;
    
    if (noRecipesMessage) {
        noRecipesMessage.classList.toggle('hidden', count > 0);
        noRecipesMessage.style.visibility = count > 0 ? "hidden" : "visible";
    }
}

function populateViewModal(recipe) {
    document.getElementById('viewRecipeTitle').innerText = recipe.name;
    document.getElementById('viewRecipeInstructions').innerText = recipe.instructions;

    const tempDisplay = document.getElementById('viewRecipeTemp');
    if (recipe.temp) {
        tempDisplay.innerText = recipe.temp + "°C";
        tempDisplay.parentElement.classList.remove('hidden'); 
    }

        const ingList = document.getElementById('viewRecipeIngredients');
        ingList.innerHTML = ''; 

        if (recipe.ingredients && recipe.ingredients.length > 0) {
        
        // Loop through the array
        recipe.ingredients.forEach(ing => { // <--- Here, we named the item "ing"
            const li = document.createElement('li');
            li.classList.add("flex", "items-start", "gap-2", "break-all");
            
            // ERROR WAS HERE: You used ${recipe.ing}, changed to ${ing}
            li.innerHTML = `<input type="checkbox" class="mt-1 shrink-0"> <span>${ing}</span>`;
            
            ingList.appendChild(li);
        });
        } else {
            ingList.innerHTML = '<li class="text-gray-500 italic">Recipe ba talaga \' to?.</li>';
        }
    }

function populateEditModal(recipe) {
    // Fill form inputs with current data
    document.getElementById('editRecipeName').value = recipe.name;
    document.getElementById('editInstructions').value = recipe.instructions;
    document.getElementById('editTypeSelect').value = recipe.type;

    // Load ingredients into tempIngredients
    tempIngredients = recipe.ingredients || [];
    updateIngredientListUI();

    // Load tags - check the boxes that match the recipe's tags
    if (recipe.tags && recipe.tags.length > 0) {
        // Uncheck all first
        document.querySelectorAll('#editTag-dropdown-menu input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked = false;
        });
        
        // Check the ones that match
        document.querySelectorAll('#editTag-dropdown-menu input[type="checkbox"]').forEach(checkbox => {
            const tagLabel = checkbox.nextElementSibling.innerText.trim();
            if (recipe.tags.includes(tagLabel)) {
                checkbox.checked = true;
            }
        });
    }

    // Store ID in the form so we know what to update later
    document.getElementById('editRecipeForm').dataset.id = recipe.id;
}


// --- UI TOGGLES ---
function toggleFilter() {
    document.getElementById('tag-dropdown-menu').classList.add('hidden');
    document.getElementById('filter-menu').classList.toggle('hidden');
}

function toggleTags() {
    document.getElementById('filter-menu').classList.add('hidden');
    document.getElementById('tag-dropdown-menu').classList.toggle('hidden');
}

// Toggle edit tags dropdown
document.getElementById('editTagsBtn')?.addEventListener('click', () => {
    document.getElementById('editTag-dropdown-menu').classList.toggle('hidden');
});

document.getElementById('typeSelect').addEventListener('change', function() {
    const timerContainer = document.getElementById('bakingTimerContainer');
    if (this.value == 'bake') {
        timerContainer.classList.remove('hidden');
    } else {
        timerContainer.classList.add('hidden');
    }
});

// --- SEARCH AND FILTER FUNCTIONALITY ---

let filteredRecipes = [];
let selectedFilters = {
    type: [],
    flavor: [],
    sort: 'name'
};

// Search functionality
const searchInput = document.querySelector('.search-input');
const searchBtn = document.querySelector('.search-btn-circle');

function performSearch() {
    const searchTerm = searchInput.value.toLowerCase();
    
    if (searchTerm === '') {
        displayRecipes(allRecipes);
    } else {
        const results = allRecipes.filter(recipe => 
            recipe.name.toLowerCase().includes(searchTerm) ||
            recipe.instructions.toLowerCase().includes(searchTerm)
        );
        displayRecipes(results);
    }
}

searchBtn.addEventListener('click', performSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSearch();
});

// Build filter menu dynamically
function buildFilterMenu() {
    const typeContainer = document.getElementById('type-container');
    const flavorContainer = document.getElementById('flavor-container');
    const sortContainer = document.getElementById('sort-container');

    // Type filters
    const types = ['bake', 'fry', 'stir', 'boil'];
    types.forEach(type => {
        const label = document.createElement('label');
        label.className = 'flex items-center px-2 py-2 hover:bg-gray-100 cursor-pointer';
        label.innerHTML = `
            <input type="checkbox" class="type-filter" value="${type}" class="mr-2">
            <span class="ml-2 text-sm">${type.charAt(0).toUpperCase() + type.slice(1)}</span>
        `;
        typeContainer.appendChild(label);
    });

    // Flavor (tags) filters
    const flavors = ['Spicy', 'Sweet', 'Sour', 'Dessert', 'Breakfast', 'Lunch', 'Dinner', 'Snack', 'Savory', 'Healthy'];
    flavors.forEach(flavor => {
        const label = document.createElement('label');
        label.className = 'flex items-center px-2 py-2 hover:bg-gray-100 cursor-pointer';
        label.innerHTML = `
            <input type="checkbox" class="flavor-filter" value="${flavor}" class="mr-2">
            <span class="ml-2 text-sm">${flavor}</span>
        `;
        flavorContainer.appendChild(label);
    });

    // Sort options
    const sortOptions = [
        { value: 'name', label: 'Name (A-Z)' },
        { value: 'newest', label: 'Newest First' }
    ];
    sortOptions.forEach(option => {
        const label = document.createElement('label');
        label.className = 'flex items-center px-2 py-2 hover:bg-gray-100 cursor-pointer';
        label.innerHTML = `
            <input type="radio" name="sort" class="sort-filter" value="${option.value}" ${option.value === 'name' ? 'checked' : ''}>
            <span class="ml-2 text-sm">${option.label}</span>
        `;
        sortContainer.appendChild(label);
    });
}

// Apply filters
function applyFilters() {
    const typeCheckboxes = document.querySelectorAll('.type-filter:checked');
    const flavorCheckboxes = document.querySelectorAll('.flavor-filter:checked');
    const sortRadio = document.querySelector('.sort-filter:checked');

    selectedFilters.type = Array.from(typeCheckboxes).map(cb => cb.value);
    selectedFilters.flavor = Array.from(flavorCheckboxes).map(cb => cb.value);
    selectedFilters.sort = sortRadio?.value || 'name';

    let results = [...allRecipes];

    // Filter by type
    if (selectedFilters.type.length > 0) {
        results = results.filter(recipe => selectedFilters.type.includes(recipe.type));
    }

    // Filter by flavor (tags)
    if (selectedFilters.flavor.length > 0) {
        results = results.filter(recipe =>
            recipe.tags && recipe.tags.some(tag => selectedFilters.flavor.includes(tag))
        );
    }

    // Sort
    if (selectedFilters.sort === 'name') {
        results.sort((a, b) => a.name.localeCompare(b.name));
    } else if (selectedFilters.sort === 'newest') {
        results.sort((a, b) => b.id - a.id);
    }

    displayRecipes(results);
    document.getElementById('filter-menu').classList.add('hidden');
}

// Display recipes
function displayRecipes(recipes) {
    const container = document.getElementById('recipe-div-container');
    container.innerHTML = '';

    recipes.forEach(recipe => {
        const card = document.createElement('div');
        card.classList.add('recipe-div', 'relative');
        card.dataset.id = recipe.id;

        let imgSrc = 'https://placehold.co/600x400?text=Yummy+Food';
        if(recipe.type === 'bake') imgSrc = 'https://placehold.co/600x400?text=Baked';
        if(recipe.type === 'fry') imgSrc = 'https://placehold.co/600x400?text=Fried';
        if(recipe.type === 'boil') imgSrc = 'https://placehold.co/600x400?text=Soup';

        card.innerHTML = `
            <button class="absolute top-3 right-3 navIcoBtn" id="editRecipe${recipe.id}" title="Edit Recipe">
                <i class="fa-solid fa-pencil"></i>
            </button>
            <div class="recipe-img">
                <img src="${recipe.imgsrc || imgSrc}" alt="${recipe.name}" class="card-image">
            </div>
            <div class="recipe-content">
                <h3>${recipe.name}</h3>
                <p class="truncate text-gray-600 text-sm">${recipe.instructions}</p>
                <span class="tag-badge">${(recipe.tags || []).join(', ')}</span>
            </div>
        `;
        container.appendChild(card);
    });

    checkRecipeCount();
}

// Apply button listener
document.getElementById('apply')?.addEventListener('click', applyFilters);

// INITIAL LOAD
loadRecipes();