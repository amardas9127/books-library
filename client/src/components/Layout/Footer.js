import React from 'react';
import { BookOpen, Heart } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <BookOpen className="h-8 w-8 text-blue-400" />
              <span className="text-xl font-bold">E-Library</span>
            </div>
            <p className="text-gray-400 mb-4">
              Your digital gateway to knowledge. Discover, borrow, and enjoy thousands of books.
            </p>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li><a href="/books" className="text-gray-400 hover:text-white">Browse Books</a></li>
              <li><a href="/register" className="text-gray-400 hover:text-white">Join Now</a></li>
              <li><a href="/login" className="text-gray-400 hover:text-white">Login</a></li>
            </ul>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-4">Categories</h3>
            <ul className="space-y-2">
              <li><a href="/books?category=Fiction" className="text-gray-400 hover:text-white">Fiction</a></li>
              <li><a href="/books?category=Science" className="text-gray-400 hover:text-white">Science</a></li>
              <li><a href="/books?category=Technology" className="text-gray-400 hover:text-white">Technology</a></li>
            </ul>
          </div>
        </div>
        
        <hr className="border-gray-800 my-8" />
        
        <div className="flex flex-col md:flex-row justify-between items-center">
          <p className="text-gray-400 text-sm">
            © 2025 E-Library Management System. All rights reserved.
          </p>
          <p className="text-gray-400 text-sm flex items-center mt-2 md:mt-0">
            Made with <Heart className="h-4 w-4 text-red-500 mx-1" /> for book lovers
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
