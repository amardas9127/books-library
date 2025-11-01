import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, BookOpen, FileText, Image, Eye, Download } from 'lucide-react';
import { booksAPI } from '../services/api';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import toast from 'react-hot-toast';

// Create a separate BookCard component for better debugging
const BookCard = ({ book }) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  const handleViewPdf = (book) => {
    if (book.pdfFile?.url) {
      window.open(`http://localhost:5000${book.pdfFile.url}`, '_blank');
    } else {
      toast.error('PDF not available for this book');
    }
  };

  const handleImageLoad = () => {
    setImageLoading(false);
    console.log('✅ Image loaded for:', book.title);
  };

  const handleImageError = (e) => {
    setImageLoading(false);
    setImageError(true);
    console.error('❌ Image failed for:', book.title);
    console.error('❌ Image URL:', e.target.src);
    console.error('❌ Cover data:', book.coverImage);
  };

  // Create the image URL
  const imageUrl = book.coverImage?.url ? `http://localhost:5000${book.coverImage.url}` : null;
  
  console.log('🖼️ Rendering card for:', book.title, 'Image URL:', imageUrl);

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
      {/* Cover Image */}
      <div className="h-48 bg-gray-200 flex items-center justify-center overflow-hidden relative">
        {imageUrl && !imageError ? (
          <>
            <img 
              src={imageUrl}
              alt={book.title}
              className="w-full h-full object-cover"
              onLoad={handleImageLoad}
              onError={handleImageError}
              crossOrigin="anonymous"
            />
            {imageLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-200">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center w-full h-full text-gray-400">
            <BookOpen className="h-16 w-16 mb-2" />
            <span className="text-sm">{imageError ? 'Failed to Load' : 'No Cover'}</span>
          </div>
        )}
      </div>

      <div className="p-4">
        {/* Book Info */}
        <div className="mb-3">
          <h3 className="text-lg font-semibold text-gray-900 mb-1 line-clamp-2 min-h-[3.5rem]">
            {book.title}
          </h3>
          <p className="text-sm text-gray-600 mb-1">by {book.author}</p>
          <span className="inline-block text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
            {book.category}
          </span>
        </div>

        {/* Description */}
        {book.description && (
          <p className="text-xs text-gray-500 mb-3 line-clamp-2 min-h-[2.5rem]">
            {book.description}
          </p>
        )}

        {/* File Indicators */}
        <div className="flex items-center space-x-2 mb-3">
          {book.coverImage && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
              <Image className="h-3 w-3 mr-1" />
              Cover
            </span>
          )}
          {book.pdfFile && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-red-100 text-red-800">
              <FileText className="h-3 w-3 mr-1" />
              PDF
            </span>
          )}
          {book.publishedYear && (
            <span className="text-xs text-gray-500">
              {book.publishedYear}
            </span>
          )}
        </div>

        {/* Availability Status */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
              book.availableCopies > 0 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              {book.availableCopies > 0 ? 'Available' : 'Not Available'}
            </span>
            <span className="text-xs text-gray-500">
              {book.availableCopies || 0}/{book.totalCopies || 0}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2">
          <Link
            to={`/books/${book._id}`}
            className="flex-1 bg-blue-600 text-white text-sm font-medium py-2 px-3 rounded-md hover:bg-blue-700 transition-colors text-center"
          >
            View Details
          </Link>
          
          {book.pdfFile && (
            <button
              onClick={() => handleViewPdf(book)}
              className="p-2 text-green-600 hover:text-green-700 hover:bg-green-50 rounded-md transition-colors"
              title="View PDF"
            >
              <Eye className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const Books = () => {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    available: false
  });

  useEffect(() => {
    fetchBooks();
    fetchCategories();
  }, [filters]);

  const fetchBooks = async () => {
    try {
      const response = await booksAPI.getAllBooks(filters);
      const booksData = response.data.data.books || response.data.books || [];
      console.log('📚 Fetched books:', booksData.length);
      console.log('🖼️ Books with covers:', booksData.filter(book => book.coverImage).length);
      setBooks(booksData);
    } catch (error) {
      toast.error('Failed to fetch books');
      console.error('Books fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await booksAPI.getCategories();
      setCategories(response.data.data.categories || response.data.categories || []);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      category: '',
      available: false
    });
  };

  if (loading) {
    return <LoadingSpinner className="min-h-screen" />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Browse Books</h1>
        
        {/* Filters */}
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="text"
                name="search"
                placeholder="Search books, authors..."
                value={filters.search}
                onChange={handleFilterChange}
                className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <select
              name="category"
              value={filters.category}
              onChange={handleFilterChange}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
            
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                name="available"
                checked={filters.available}
                onChange={handleFilterChange}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Available only</span>
            </label>

            <button
              onClick={clearFilters}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Clear Filters
            </button>
          </div>

          {/* Results Count */}
          <div className="mt-4 text-sm text-gray-600">
            {books.length > 0 ? (
              <span>Found {books.length} book{books.length !== 1 ? 's' : ''}</span>
            ) : (
              <span>No books match your criteria</span>
            )}
          </div>
        </div>

        {/* Books Grid */}
        {books.length === 0 ? (
          <div className="text-center py-12">
            <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No books found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {Object.values(filters).some(filter => filter) 
                ? "Try adjusting your search criteria or clear filters." 
                : "No books are currently available in the library."
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {books.map(book => (
              <BookCard key={book._id} book={book} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Books;
