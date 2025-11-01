import React, { useState, useEffect } from 'react';
import { User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { borrowAPI } from '../services/api';
import toast from 'react-hot-toast';

const Profile = () => {
  const { user } = useAuth();
  const [borrowedBooks, setBorrowedBooks] = useState({
    activeBorrowedBooks: [],
    borrowHistory: []
  });
  const [loading, setLoading] = useState(true);

  // Modal state
  const [showConfirm, setShowConfirm] = useState(false);
  const [bookToReturn, setBookToReturn] = useState(null);

  useEffect(() => {
    fetchBorrowedBooks();
  }, []);

  const fetchBorrowedBooks = async () => {
    try {
      const response = await borrowAPI.getUserBorrowedBooks();
      setBorrowedBooks(response.data.data);
    } catch (error) {
      toast.error('Failed to fetch borrowed books');
    } finally {
      setLoading(false);
    }
  };

  // Show confirm modal for this book
  const confirmReturn = (book) => {
    setBookToReturn(book);
    setShowConfirm(true);
  };

  // Handle return after confirmation
  const handleReturn = async () => {
    if (!bookToReturn) return;
    try {
      await borrowAPI.returnBook(bookToReturn.book._id);
      toast.success('Book returned successfully!');
      fetchBorrowedBooks();
      setShowConfirm(false);
      setBookToReturn(null);
    } catch (error) {
      toast.error('Failed to return book');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Profile Header */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center">
          <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mr-4">
            <User className="h-8 w-8 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{user?.name}</h1>
            <p className="text-gray-600">{user?.email}</p>
            <span
              className={`inline-block mt-2 px-3 py-1 rounded-full text-sm ${
                user?.role === 'admin'
                  ? 'bg-purple-100 text-purple-800'
                  : 'bg-green-100 text-green-800'
              }`}
            >
              {user?.role === 'admin' ? 'Administrator' : 'Member'}
            </span>
          </div>
        </div>
      </div>

      {/* Currently Borrowed Books */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          Currently Borrowed Books
        </h2>
        {borrowedBooks.activeBorrowedBooks.length === 0 ? (
          <p className="text-gray-500">No books currently borrowed</p>
        ) : (
          <div className="space-y-4">
            {borrowedBooks.activeBorrowedBooks.map((borrowed) => (
              <div
                key={borrowed._id}
                className="border rounded-lg p-4 flex justify-between items-center"
              >
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {borrowed.book.title}
                  </h3>
                  <p className="text-gray-600 text-sm">
                    by {borrowed.book.author}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Due: {new Date(borrowed.dueDate).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  {/* View Book Button */}
                  {borrowed.book.pdfFile?.url && (
                    <button
                      onClick={() => {
                        const pdfUrl = borrowed.book.pdfFile.url.startsWith('http')
                          ? borrowed.book.pdfFile.url
                          : `http://localhost:5000${borrowed.book.pdfFile.url}`;
                        window.open(pdfUrl, '_blank');
                      }}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                    >
                      View Book
                    </button>
                  )}

                  {/* Return Book Button */}
                  <button
                    onClick={() => confirmReturn(borrowed)}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                  >
                    Return Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Borrow History */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Borrow History</h2>
        {borrowedBooks.borrowHistory.length === 0 ? (
          <p className="text-gray-500">No borrowing history</p>
        ) : (
          <div className="space-y-4">
            {borrowedBooks.borrowHistory.map((borrowed) => (
              <div
                key={borrowed._id}
                className="border rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {borrowed.book.title}
                    </h3>
                    <p className="text-gray-600 text-sm">
                      by {borrowed.book.author}
                    </p>
                  </div>
                  <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm">
                    Returned
                  </span>
                </div>
                <div className="mt-2 text-sm text-gray-500 grid grid-cols-2 gap-4">
                  <p>
                    Borrowed:{' '}
                    {new Date(borrowed.borrowDate).toLocaleDateString()}
                  </p>
                  <p>
                    Returned:{' '}
                    {new Date(borrowed.returnDate).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-sm w-full">
            <h3 className="text-lg font-semibold mb-4">
              Confirm Return
            </h3>
            <p>
              Are you sure you want to return{' '}
              <strong>{bookToReturn.book.title}</strong>?
            </p>
            <div className="mt-6 flex justify-end space-x-4">
              <button
                onClick={() => {
                  setShowConfirm(false);
                  setBookToReturn(null);
                }}
                className="px-4 py-2 text-white bg-red-600 rounded border border-gray-300 hover:bg-red-700"
              >
                Cancel
              </button>
              <button
                onClick={handleReturn}
                className="px-4 py-2 rounded bg-green-600 text-white hover:bg-green-700"
              >
                Yes, Return
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
