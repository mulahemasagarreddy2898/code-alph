// AeroCards - Flashcard Quiz Application Logic

// Initial Default Flashcards
const defaultCards = [
  {
    question: "What is the difference between synchronous and asynchronous code?",
    answer: "Synchronous code is blocking; tasks execute sequentially. Asynchronous code is non-blocking; tasks run in the background (like API requests) and notify the main thread upon completion, allowing other code to execute in the meantime.",
    category: "JavaScript"
  },
  {
    question: "What does the CSS property 'box-sizing: border-box' do?",
    answer: "It forces the browser to include padding and border in the element's total declared width and height. This makes layouts highly predictable and easier to size.",
    category: "CSS"
  },
  {
    question: "What is Spaced Repetition in learning science?",
    answer: "An evidence-based learning technique where cards are reviewed at increasing intervals (e.g., 1 day, 3 days, 7 days) to exploit the psychological spacing effect, optimizing long-term retention.",
    category: "Study Tips"
  },
  {
    question: "What is the Big O time complexity of searching in a Balanced Binary Search Tree (BST)?",
    answer: "In the average and best cases, it is O(log n). In the worst case (e.g., if unbalanced/skewed), it could degenerate to O(n).",
    category: "Algorithms"
  },
  {
    question: "What is a Closure in JavaScript?",
    answer: "A closure is the combination of a function bundled together with references to its surrounding state (the lexical environment). It gives an inner function access to the outer scope even after the outer function has executed.",
    category: "JavaScript"
  }
];

// Application State
let cards = [];
let filteredCards = [];
let currentIndex = 0;
let isFlipped = false;
let currentCategory = "all";
let searchQuery = "";

// DOM Elements
const statTotalCards = document.getElementById("stat-total-cards");
const statStudiedPercentage = document.getElementById("stat-studied-percentage");
const deckSelect = document.getElementById("deck-select");

const emptyState = document.getElementById("empty-state");
const flashcardContainer = document.getElementById("flashcard-container");
const cardInner = document.getElementById("card-inner");
const cardFrontCategory = document.getElementById("card-front-category");
const cardFrontQuestion = document.getElementById("card-front-question");
const cardBackCategory = document.getElementById("card-back-category");
const cardBackAnswer = document.getElementById("card-back-answer");

const showAnswerBtn = document.getElementById("show-answer-btn");
const showQuestionBtn = document.getElementById("show-question-btn");
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const progressText = document.getElementById("progress-text");
const progressBarFill = document.getElementById("progress-bar-fill");
const navControls = document.getElementById("nav-controls");

const manageModal = document.getElementById("manage-modal");
const manageDeckBtn = document.getElementById("manage-deck-btn");
const closeModalBtn = document.getElementById("close-modal-btn");
const emptyCreateBtn = document.getElementById("empty-create-btn");

const cardForm = document.getElementById("card-form");
const editCardIndexInput = document.getElementById("edit-card-index");
const cardQuestionInput = document.getElementById("card-question");
const cardAnswerInput = document.getElementById("card-answer");
const cardCategoryInput = document.getElementById("card-category");
const submitCardBtn = document.getElementById("submit-card-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const formHeadingTitle = document.getElementById("form-heading-title");
const categorySuggestions = document.getElementById("category-suggestions");

const cardSearchInput = document.getElementById("card-search-input");
const cardsListContainer = document.getElementById("cards-list-container");
const modalCardCount = document.getElementById("modal-card-count");

const toastContainer = document.getElementById("toast-container");

// Initialize Application
function init() {
  loadCards();
  setupEventListeners();
  updateCategoryDropdown();
  filterAndRenderDeck();
  lucide.createIcons();
}

// Load cards from LocalStorage
function loadCards() {
  const stored = localStorage.getItem("aerocards_flashcards");
  if (stored) {
    try {
      cards = JSON.parse(stored);
    } catch (e) {
      console.error("Failed to parse stored flashcards, loading defaults.", e);
      cards = [...defaultCards];
    }
  } else {
    cards = [...defaultCards];
    saveToStorage();
  }
}

// Save cards to LocalStorage
function saveToStorage() {
  localStorage.setItem("aerocards_flashcards", JSON.stringify(cards));
}

// Set up UI Event Listeners
function setupEventListeners() {
  // Card Flip Click Actions
  flashcardContainer.addEventListener("click", (e) => {
    // Avoid double flip if clicking the button inside
    if (e.target.closest("button")) return;
    flipCard();
  });
  
  showAnswerBtn.addEventListener("click", flipCard);
  showQuestionBtn.addEventListener("click", flipCard);

  // Navigation
  prevBtn.addEventListener("click", previousCard);
  nextBtn.addEventListener("click", nextCard);

  // Keyboard Navigation
  document.addEventListener("keydown", handleKeyboardNav);

  // Category Filtering
  deckSelect.addEventListener("change", (e) => {
    currentCategory = e.target.value;
    currentIndex = 0;
    resetFlip();
    filterAndRenderDeck();
  });

  // Modal Open/Close
  manageDeckBtn.addEventListener("click", openManageModal);
  closeModalBtn.addEventListener("click", closeManageModal);
  emptyCreateBtn.addEventListener("click", openManageModal);
  
  // Close modal when clicking overlay
  manageModal.addEventListener("click", (e) => {
    if (e.target === manageModal) {
      closeManageModal();
    }
  });

  // Form submission (Add / Edit Card)
  cardForm.addEventListener("submit", handleFormSubmit);
  cancelEditBtn.addEventListener("click", resetForm);

  // Search input in modal
  cardSearchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value.toLowerCase();
    renderManageList();
  });
}

// Keyboard navigation listener
function handleKeyboardNav(e) {
  // Don't trigger hotkeys if typing in inputs/textareas
  if (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA") {
    return;
  }

  if (e.code === "Space") {
    e.preventDefault(); // Prevent page scroll
    flipCard();
  } else if (e.code === "ArrowLeft") {
    previousCard();
  } else if (e.code === "ArrowRight") {
    nextCard();
  } else if (e.code === "Escape") {
    if (!manageModal.classList.contains("hidden")) {
      closeManageModal();
    }
  }
}

// Flip Card Action
function flipCard() {
  if (filteredCards.length === 0) return;
  isFlipped = !isFlipped;
  if (isFlipped) {
    cardInner.classList.add("is-flipped");
  } else {
    cardInner.classList.remove("is-flipped");
  }
}

// Reset flip state to front face
function resetFlip() {
  isFlipped = false;
  cardInner.classList.remove("is-flipped");
}

// Move to next card
function nextCard() {
  if (currentIndex < filteredCards.length - 1) {
    currentIndex++;
    resetFlip();
    renderActiveCard();
  }
}

// Move to previous card
function previousCard() {
  if (currentIndex > 0) {
    currentIndex--;
    resetFlip();
    renderActiveCard();
  }
}

// Filter and render the deck based on current Category
function filterAndRenderDeck() {
  if (currentCategory === "all") {
    filteredCards = [...cards];
  } else {
    filteredCards = cards.filter(card => card.category === currentCategory);
  }

  // Adjust current index if it exceeds array boundaries
  if (currentIndex >= filteredCards.length) {
    currentIndex = Math.max(0, filteredCards.length - 1);
  }

  updateStats();
  renderActiveCard();
}

// Update App stats and progress
function updateStats() {
  statTotalCards.textContent = cards.length;
  
  if (filteredCards.length === 0) {
    statStudiedPercentage.textContent = "0%";
    return;
  }
  
  // Progress formula: position of current card relative to total deck size
  const studiedPercentage = Math.round(((currentIndex + 1) / filteredCards.length) * 100);
  statStudiedPercentage.textContent = `${studiedPercentage}%`;
}

// Render active card based on filtered cards and current index
function renderActiveCard() {
  if (filteredCards.length === 0) {
    // Show empty state
    flashcardContainer.classList.add("hidden");
    navControls.classList.add("hidden");
    emptyState.classList.remove("hidden");
    return;
  }

  // Show normal workspace
  flashcardContainer.classList.remove("hidden");
  navControls.classList.remove("hidden");
  emptyState.classList.add("hidden");

  const card = filteredCards[currentIndex];

  // Populate card texts safely
  cardFrontCategory.textContent = card.category || "General";
  cardFrontQuestion.textContent = card.question;
  cardBackCategory.textContent = card.category || "General";
  cardBackAnswer.textContent = card.answer;

  // Update progress
  progressText.textContent = `Card ${currentIndex + 1} of ${filteredCards.length}`;
  const fillPercentage = ((currentIndex + 1) / filteredCards.length) * 100;
  progressBarFill.style.width = `${fillPercentage}%`;

  // Disable controls if necessary
  prevBtn.disabled = currentIndex === 0;
  nextBtn.disabled = currentIndex === filteredCards.length - 1;
}

// Update dropdown filters and suggestions
function updateCategoryDropdown() {
  const categories = [...new Set(cards.map(c => c.category).filter(Boolean))];
  
  // Preserve current selection if possible
  const prevSelected = deckSelect.value;
  
  // Clear non-default options
  deckSelect.innerHTML = '<option value="all">All Categories</option>';
  categorySuggestions.innerHTML = '';

  categories.forEach(cat => {
    // For deck filtering dropdown
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    deckSelect.appendChild(option);

    // For form suggestions datalist
    const listOption = document.createElement("option");
    listOption.value = cat;
    categorySuggestions.appendChild(listOption);
  });

  // Re-select category if it still exists
  if (categories.includes(prevSelected)) {
    deckSelect.value = prevSelected;
    currentCategory = prevSelected;
  } else {
    deckSelect.value = "all";
    currentCategory = "all";
  }
}

// Open Manage Modal
function openManageModal() {
  manageModal.classList.remove("hidden");
  renderManageList();
  lucide.createIcons();
}

// Close Manage Modal
function closeManageModal() {
  manageModal.classList.add("hidden");
  resetForm();
  filterAndRenderDeck(); // Ensure modifications show immediately
  updateCategoryDropdown();
  lucide.createIcons();
}

// Handle Form Submission (Add / Edit)
function handleFormSubmit(e) {
  e.preventDefault();
  
  const questionValue = cardQuestionInput.value.trim();
  const answerValue = cardAnswerInput.value.trim();
  const categoryValue = cardCategoryInput.value.trim() || "General";
  const editIndex = editCardIndexInput.value;

  if (!questionValue || !answerValue) {
    showToast("Please fill out both Question and Answer fields.", "error");
    return;
  }

  if (editIndex !== "") {
    // Mode: Editing Card
    const targetIdx = parseInt(editIndex, 10);
    
    // Find original index from filtered list or standard cards
    // In edit mode, we store the absolute index of `cards` array
    if (targetIdx >= 0 && targetIdx < cards.length) {
      cards[targetIdx] = {
        question: questionValue,
        answer: answerValue,
        category: categoryValue
      };
      
      saveToStorage();
      showToast("Flashcard updated successfully!", "success");
      resetForm();
      renderManageList();
      updateCategoryDropdown();
      filterAndRenderDeck();
    }
  } else {
    // Mode: Adding Card
    const newCard = {
      question: questionValue,
      answer: answerValue,
      category: categoryValue
    };
    
    cards.push(newCard);
    saveToStorage();
    showToast("Flashcard added successfully!", "success");
    resetForm();
    renderManageList();
    updateCategoryDropdown();
    filterAndRenderDeck();

    // Scroll list container to bottom to show new card
    setTimeout(() => {
      cardsListContainer.scrollTop = cardsListContainer.scrollHeight;
    }, 50);
  }
  lucide.createIcons();
}

// Reset modal creation/edit form
function resetForm() {
  cardForm.reset();
  editCardIndexInput.value = "";
  submitCardBtn.innerHTML = '<i data-lucide="plus-circle"></i><span>Add Card</span>';
  cancelEditBtn.classList.add("hidden");
  formHeadingTitle.textContent = "Create New Flashcard";
  lucide.createIcons();
}

// Populates manage list inside modal
function renderManageList() {
  cardsListContainer.innerHTML = "";
  
  // Filters cards based on search query inside the modal
  const filteredList = cards.map((c, i) => ({ ...c, originalIndex: i }))
    .filter(c => {
      const qMatch = c.question.toLowerCase().includes(searchQuery);
      const aMatch = c.answer.toLowerCase().includes(searchQuery);
      const cMatch = c.category.toLowerCase().includes(searchQuery);
      return qMatch || aMatch || cMatch;
    });

  modalCardCount.textContent = filteredList.length;

  if (filteredList.length === 0) {
    cardsListContainer.innerHTML = `
      <div class="empty-state" style="height: auto; padding: 20px; border-style: solid;">
        <p style="font-size: 0.85rem;">No matching cards found.</p>
      </div>
    `;
    return;
  }

  filteredList.forEach(item => {
    const cardEl = document.createElement("div");
    cardEl.className = "card-item";
    
    cardEl.innerHTML = `
      <div class="card-item-details">
        <span class="card-item-question">${escapeHTML(item.question)}</span>
        <div class="card-item-meta">
          <span class="card-item-category">${escapeHTML(item.category)}</span>
        </div>
      </div>
      <div class="card-item-actions">
        <button class="btn-icon btn-edit" data-idx="${item.originalIndex}" title="Edit Card">
          <i data-lucide="pencil"></i>
        </button>
        <button class="btn-icon btn-delete" data-idx="${item.originalIndex}" title="Delete Card">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    `;

    // Hook edit & delete button click handlers
    cardEl.querySelector(".btn-edit").addEventListener("click", () => populateFormForEdit(item.originalIndex));
    cardEl.querySelector(".btn-delete").addEventListener("click", () => deleteCard(item.originalIndex));

    cardsListContainer.appendChild(cardEl);
  });
  
  lucide.createIcons();
}

// Load card values to edit
function populateFormForEdit(originalIndex) {
  const card = cards[originalIndex];
  if (!card) return;

  editCardIndexInput.value = originalIndex;
  cardQuestionInput.value = card.question;
  cardAnswerInput.value = card.answer;
  cardCategoryInput.value = card.category;

  formHeadingTitle.textContent = "Edit Flashcard";
  submitCardBtn.innerHTML = '<i data-lucide="save"></i><span>Save Changes</span>';
  cancelEditBtn.classList.remove("hidden");
  
  cardQuestionInput.focus();
  lucide.createIcons();
}

// Delete Flashcard Action
function deleteCard(originalIndex) {
  const card = cards[originalIndex];
  if (!card) return;

  if (confirm(`Are you sure you want to delete this flashcard?\n\n"${card.question.substring(0, 50)}..."`)) {
    // If we're deleting a card that is currently being edited, reset form
    if (editCardIndexInput.value === String(originalIndex)) {
      resetForm();
    }
    
    cards.splice(originalIndex, 1);
    saveToStorage();
    showToast("Flashcard deleted successfully.", "info");
    
    // Adjust currentIndex if necessary
    if (currentIndex >= cards.length && currentIndex > 0) {
      currentIndex--;
    }
    
    renderManageList();
    updateCategoryDropdown();
    filterAndRenderDeck();
  }
}

// Escape HTML utility helper
function escapeHTML(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Trigger standard Toast Notification
function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  
  let icon = "info";
  if (type === "success") icon = "check-circle";
  if (type === "error") icon = "alert-triangle";

  toast.innerHTML = `
    <i data-lucide="${icon}"></i>
    <span>${message}</span>
  `;

  toastContainer.appendChild(toast);
  lucide.createIcons();

  // Animate Entrance
  setTimeout(() => toast.classList.add("show"), 10);

  // Auto Dismiss after 3s
  setTimeout(() => {
    toast.classList.remove("show");
    // Remove element from DOM after transition finishes
    toast.addEventListener("transitionend", () => {
      toast.remove();
    });
  }, 3000);
}

// Start App when DOM is ready
document.addEventListener("DOMContentLoaded", init);
