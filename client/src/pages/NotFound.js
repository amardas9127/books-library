import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Home } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <BookOpen className="mx-auto h-24 w-24 text-gray-400 mb-4" />
        <h1 className="text-6xl font-bold text-gray-900 mb-2">404</h1>
        <h2 className="text-2xl font-semibold text-gray-700 mb-4">Page Not Found</h2>
        <p className="text-gray-500 mb-8">The page you're looking for doesn't exist.</p>
        <div className="space-x-4">
          <Link
            to="/"
            className="inline-flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            <Home className="h-4 w-4 mr-2" />
            Go Home
          </Link>
          <Link
            to="/books"
            className="inline-flex items-center bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
          >
            <BookOpen className="h-4 w-4 mr-2" />
            Browse Books
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
