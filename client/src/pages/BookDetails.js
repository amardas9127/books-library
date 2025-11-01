import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Book, User, FileText, Image, Eye, Download, Calendar, Hash } from 'lucide-react';
import { booksAPI, borrowAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const BookDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  useEffect(() => {
    fetchBook();
  }, [id]);

  const fetchBook = async () => {
    try {
      const response = await booksAPI.getBook(id);
      setBook(response.data.data.book || response.data.book);
      console.log('📚 Book details:', response.data.data.book || response.data.book);
    } catch (error) {
      toast.error('Failed to fetch book details');
      navigate('/books');
    } finally {
      setLoading(false);
    }
  };

  const handleBorrow = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to borrow books');
      navigate('/login');
      return;
    }

    try {
      await borrowAPI.borrowBook(id);
      toast.success('Book borrowed successfully!');
      fetchBook();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to borrow book');
    }
  };


  const handleImageLoad = () => {
    setImageLoading(false);
  };

  const handleImageError = () => {
    setImageLoading(false);
    setImageError(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading book details...</p>
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Book className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Book not found</h2>
          <p className="text-gray-600 mb-4">The book you're looking for doesn't exist.</p>
          <button 
            onClick={() => navigate('/books')} 
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            Back to Books
          </button>
        </div>
      </div>
    );
  }

  const imageUrl = book.coverImage?.url ? `http://localhost:5000${book.coverImage.url}` : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Back Button */}
      <button 
        onClick={() => navigate('/books')} 
        className="flex items-center text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Books
      </button>

      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="lg:flex">
          {/* Cover Image Section */}
          <div className="lg:w-1/3 bg-gray-200 flex items-center justify-center h-64 lg:h-96 relative">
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
              <div className="flex flex-col items-center justify-center text-gray-400">
                <Book className="h-24 w-24 mb-2" />
                <span className="text-sm">{imageError ? 'Failed to Load Cover' : 'No Cover Available'}</span>
              </div>
            )}
          </div>

          {/* Book Details Section */}
          <div className="lg:w-2/3 p-6 lg:p-8">
            {/* Title and Author */}
            <div className="mb-6">
              <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-3">{book.title}</h1>
              <div className="flex items-center text-lg text-gray-600 mb-3">
                <User className="h-5 w-5 mr-2" />
                <span>by {book.author}</span>
              </div>
              
              {/* Category and Metadata */}
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className="inline-block bg-blue-100 text-blue-800 text-sm px-3 py-1 rounded-full">
                  {book.category}
                </span>
                
                {book.publishedYear && (
                  <span className="inline-flex items-center text-sm text-gray-600">
                    <Calendar className="h-4 w-4 mr-1" />
                    {book.publishedYear}
                  </span>
                )}
                
                {book.isbn && (
                  <span className="inline-flex items-center text-sm text-gray-600">
                    <Hash className="h-4 w-4 mr-1" />
                    {book.isbn}
                  </span>
                )}
              </div>

              {/* File Indicators */}
              <div className="flex items-center space-x-3 mb-4">
                {book.coverImage && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-800">
                    <Image className="h-4 w-4 mr-1" />
                    Cover Image
                  </span>
                )}
                {book.pdfFile && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-red-100 text-red-800">
                    <FileText className="h-4 w-4 mr-1" />
                    PDF Available
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            {book.description && (
              <div className="mb-6">
                <h3 className="text-xl font-semibold mb-3">Description</h3>
                <p className="text-gray-700 leading-relaxed">{book.description}</p>
              </div>
            )}

            {/* Availability Status */}
            <div className="mb-6">
              <h3 className="text-xl font-semibold mb-3">Availability</h3>
              <div className="flex items-center space-x-4">
                <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                  book.availableCopies > 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {book.availableCopies > 0 ? '✓ Available for borrowing' : '✗ Currently unavailable'}
                </div>
                <span className="text-sm text-gray-600">
                  {book.availableCopies || 0} of {book.totalCopies || 0} copies available
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              {/* Borrow Button */}
              {isAuthenticated && user?.role === 'user' && (
                <button
                  onClick={handleBorrow}
                  disabled={book.availableCopies === 0}
                  className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                    book.availableCopies > 0
                      ? 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-500'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {book.availableCopies > 0 ? 'Borrow This Book' : 'Not Available'}
                </button>
              )}

             
            </div>

            {/* Login Prompt for Unauthenticated Users */}
            {!isAuthenticated && (
              <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-yellow-800 text-sm">
                      <button 
                        onClick={() => navigate('/login')}
                        className="font-medium underline hover:text-yellow-900"
                      >
                        Login
                      </button> or{' '}
                      <button 
                        onClick={() => navigate('/register')}
                        className="font-medium underline hover:text-yellow-900"
                      >
                        register
                      </button> to borrow this book and access all features.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Admin Notice */}
            {isAuthenticated && user?.role === 'admin' && (
              <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-blue-800 text-sm">
                  <strong>Admin Note:</strong> You are viewing this as an administrator. Regular users can borrow this book if available.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Additional Information Section */}
        {(book.publishedYear || book.isbn || book.createdAt) && (
          <div className="border-t border-gray-200 bg-gray-50 px-6 lg:px-8 py-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Additional Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              {book.publishedYear && (
                <div>
                  <span className="font-medium text-gray-700">Published Year:</span>
                  <span className="ml-2 text-gray-600">{book.publishedYear}</span>
                </div>
              )}
              {book.isbn && (
                <div>
                  <span className="font-medium text-gray-700">ISBN:</span>
                  <span className="ml-2 text-gray-600">{book.isbn}</span>
                </div>
              )}
              {book.createdAt && (
                <div>
                  <span className="font-medium text-gray-700">Added to Library:</span>
                  <span className="ml-2 text-gray-600">
                    {new Date(book.createdAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookDetails;
