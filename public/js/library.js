// Library page functionality

let allBooks = [];
let filteredBooks = [];

document.addEventListener('DOMContentLoaded', () => {
    loadBooksAndGenres();
    setupSearchAndFilter();
});

// Load books and genres
async function loadBooksAndGenres() {
    try {
        // Load books and genres in parallel
        const [booksResponse, genresResponse] = await Promise.all([
            fetch('/api/books'),
            fetch('/api/genres')
        ]);
        
        if (booksResponse.ok && genresResponse.ok) {
            allBooks = await booksResponse.json();
            const genres = await genresResponse.json();
            
            populateGenreFilter(genres);
            displayBooks(allBooks);
        } else {
            throw new Error('Failed to load data');
        }
    } catch (error) {
        console.error('Error loading books:', error);
        showError('Failed to load books. Please try again.');
    } finally {
        hideLoading();
    }
}

// Populate genre filter dropdown
function populateGenreFilter(genres) {
    const genreFilter = document.getElementById('genreFilter');
    
    // Clear existing options except "All Genres"
    genreFilter.innerHTML = '<option value="">All Genres</option>';
    
    genres.forEach(genre => {
        const option = document.createElement('option');
        option.value = genre;
        option.textContent = genre;
        genreFilter.appendChild(option);
    });
}

// Setup search and filter functionality
function setupSearchAndFilter() {
    const searchInput = document.getElementById('searchInput');
    const genreFilter = document.getElementById('genreFilter');
    
    // Debounced search
    let searchTimeout;
    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            filterAndDisplayBooks();
        }, 300);
    });
    
    genreFilter.addEventListener('change', filterAndDisplayBooks);
}

// Filter and display books based on search and genre
function filterAndDisplayBooks() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const selectedGenre = document.getElementById('genreFilter').value;
    
    filteredBooks = allBooks.filter(book => {
        const matchesSearch = !searchTerm || 
            book.title.toLowerCase().includes(searchTerm) || 
            book.author.toLowerCase().includes(searchTerm);
            
        const matchesGenre = !selectedGenre || book.genre === selectedGenre;
        
        return matchesSearch && matchesGenre;
    });
    
    displayBooks(filteredBooks);
}

// Display books in the grid
function displayBooks(books) {
    const booksGrid = document.getElementById('booksGrid');
    const noResults = document.getElementById('noResults');
    
    if (books.length === 0) {
        booksGrid.style.display = 'none';
        noResults.style.display = 'block';
        return;
    }
    
    noResults.style.display = 'none';
    booksGrid.style.display = 'grid';
    
    booksGrid.innerHTML = books.map(book => `
        <div class="book-card">
            <img src="${book.cover_image || 'https://images.pexels.com/photos/159866/books-book-pages-read-literature-159866.jpeg'}" 
                 alt="${book.title}" class="book-image"
                 onerror="this.src='https://images.pexels.com/photos/159866/books-book-pages-read-literature-159866.jpeg'">
            <div class="book-info">
                <h3 class="book-title">${book.title}</h3>
                <p class="book-author">by ${book.author}</p>
                <span class="book-genre">${book.genre}</span>
                <div class="book-status">
                    <span class="status-badge ${book.available ? 'status-available' : 'status-unavailable'}">
                        ${book.available ? 'Available' : 'Checked Out'}
                    </span>
                    ${createActionButton(book)}
                </div>
            </div>
        </div>
    `).join('');
}

// Create action button based on book availability and user auth
function createActionButton(book) {
    if (!book.available) {
        return '<button class="btn btn-small btn-secondary" disabled>Not Available</button>';
    }
    
    // Check if user is logged in (this will be handled by the auth check)
    return `<button class="btn btn-small btn-primary" onclick="borrowBook(${book.id})">Borrow Book</button>`;
}

// Borrow book function
async function borrowBook(bookId) {
    try {
        // Check if user is authenticated
        const sessionResponse = await fetch('/api/session');
        
        if (!sessionResponse.ok) {
            showMessage('Please login to borrow books', 'warning');
            setTimeout(() => {
                window.location.href = '/login';
            }, 2000);
            return;
        }
        
        const response = await fetch('/api/borrow', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ bookId })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage('Book borrowed successfully!', 'success');
            // Reload books to update availability
            loadBooksAndGenres();
        } else {
            showMessage(data.error || 'Failed to borrow book', 'danger');
        }
    } catch (error) {
        console.error('Error borrowing book:', error);
        showMessage('Network error. Please try again.', 'danger');
    }
}

// Hide loading indicator
function hideLoading() {
    const loading = document.getElementById('loading');
    const booksGrid = document.getElementById('booksGrid');
    
    loading.style.display = 'none';
    booksGrid.style.display = 'grid';
}

// Show error message
function showError(message) {
    const booksGrid = document.getElementById('booksGrid');
    const noResults = document.getElementById('noResults');
    
    booksGrid.style.display = 'none';
    noResults.innerHTML = `
        <h3>Error Loading Books</h3>
        <p>${message}</p>
        <button class="btn btn-primary" onclick="location.reload()">Try Again</button>
    `;
    noResults.style.display = 'block';
}

// Show message function (reuse from main.js)
function showMessage(message, type = 'success') {
    const messageContainer = document.getElementById('messageContainer');
    if (!messageContainer) return;
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.style.cssText = `
        margin-bottom: 1rem;
        box-shadow: var(--shadow-lg);
        animation: slideIn 0.3s ease-out;
    `;
    alertDiv.textContent = message;
    
    messageContainer.appendChild(alertDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                if (alertDiv.parentNode) {
                    alertDiv.parentNode.removeChild(alertDiv);
                }
            }, 300);
        }
    }, 5000);
}