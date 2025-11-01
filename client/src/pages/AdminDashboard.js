import React, { useState, useEffect } from "react";
import {
  Book,
  Users,
  Plus,
  X,
  Edit,
  Trash2,
  Save,
  Upload,
  FileText,
  Image,
  Eye,
} from "lucide-react";
import { booksAPI, usersAPI } from "../services/api";
import api from "../services/api";
import toast from "react-hot-toast";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState({});
  const [books, setBooks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [bookForm, setBookForm] = useState({
    title: "",
    author: "",
    category: "",
    description: "",
    totalCopies: 1,
    publishedYear: "",
    isbn: "",
    coverImage: null,
    pdfFile: null,
  });
  const [editingBook, setEditingBook] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const [previewImages, setPreviewImages] = useState({
    coverImage: null,
  });

  const categories = [
    "Fiction",
    "Non-Fiction",
    "Science",
    "Technology",
    "History",
    "Biography",
    "Self-Help",
    "Business",
    "Health",
    "Arts",
    "Religion",
    "Philosophy",
    "Education",
    "Children",
    "Romance",
    "Mystery",
    "Fantasy",
    "Horror",
    "Poetry",
    "Other",
  ];

  useEffect(() => {
    fetchStats();
    if (activeTab === "books") fetchBooks();
    if (activeTab === "users") fetchUsers();
  }, [activeTab]);

  const fetchStats = async () => {
    try {
      const response = await usersAPI.getAdminStats();
      setStats(response.data.data.stats || response.data.data || {});
    } catch (error) {
      toast.error("Failed to fetch statistics");
      console.error("Stats error:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBooks = async () => {
    try {
      const response = await booksAPI.getAllBooks({});
      setBooks(response.data.data.books || response.data.books || []);
    } catch (error) {
      toast.error("Failed to fetch books");
      console.error("Books error:", error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await usersAPI.getAllUsers({});
      setUsers(response.data.data.users || response.data.users || []);
    } catch (error) {
      toast.error("Failed to fetch users");
      console.error("Users error:", error);
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!bookForm.title.trim()) errors.title = "Title is required";
    if (!bookForm.author.trim()) errors.author = "Author is required";
    if (!bookForm.category) errors.category = "Category is required";
    if (!bookForm.totalCopies || bookForm.totalCopies < 1)
      errors.totalCopies = "Total copies must be at least 1";

    // File validation
    if (bookForm.coverImage) {
      const allowedTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
      ];
      if (!allowedTypes.includes(bookForm.coverImage.type)) {
        errors.coverImage = "Only JPG, PNG, and GIF images are allowed";
      } else if (bookForm.coverImage.size > 5 * 1024 * 1024) {
        errors.coverImage = "Cover image must be less than 5MB";
      }
    }

    if (bookForm.pdfFile) {
      if (bookForm.pdfFile.type !== "application/pdf") {
        errors.pdfFile = "Only PDF files are allowed";
      } else if (bookForm.pdfFile.size > 50 * 1024 * 1024) {
        errors.pdfFile = "PDF file must be less than 50MB";
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFileChange = (fieldName, file) => {
    if (file) {
      setBookForm({ ...bookForm, [fieldName]: file });

      // Create preview for images
      if (fieldName === "coverImage" && file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setPreviewImages((prev) => ({
            ...prev,
            coverImage: e.target.result,
          }));
        };
        reader.readAsDataURL(file);
      }
    } else {
      setBookForm({ ...bookForm, [fieldName]: null });
      if (fieldName === "coverImage") {
        setPreviewImages((prev) => ({ ...prev, coverImage: null }));
      }
    }
  };

  const handleAddBook = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setUploading(true);
    try {
      // Check if we have files to upload OR if we're updating
      const hasFiles = bookForm.coverImage || bookForm.pdfFile;
      const isUpdate = !!editingBook;

      if (hasFiles || isUpdate) {
        console.log(
          isUpdate
            ? "🔄 Updating book with potential files..."
            : "📁 Uploading book with files..."
        );
        const formData = new FormData();

        // Add text fields
        formData.append("title", bookForm.title);
        formData.append("author", bookForm.author);
        formData.append("category", bookForm.category);
        formData.append("description", bookForm.description || "");
        formData.append("totalCopies", bookForm.totalCopies.toString());
        if (bookForm.publishedYear) {
          formData.append("publishedYear", bookForm.publishedYear.toString());
        }
        if (bookForm.isbn) {
          formData.append("isbn", bookForm.isbn);
        }

        // Add files only if new files are selected
        if (bookForm.coverImage) {
          formData.append("coverImage", bookForm.coverImage);
          console.log("🖼️ Added cover image:", bookForm.coverImage.name);
        }
        if (bookForm.pdfFile) {
          formData.append("pdfFile", bookForm.pdfFile);
          console.log("📄 Added PDF file:", bookForm.pdfFile.name);
        }

        // Log FormData contents
        console.log("📦 FormData contents:");
        for (let [key, value] of formData.entries()) {
          console.log(`  ${key}:`, value);
        }

        // Use direct API call for file upload
        if (editingBook) {
          const response = await api.put(
            `/books/${editingBook._id}`,
            formData,
            {
              headers: { "Content-Type": "multipart/form-data" },
            }
          );
          console.log("✅ Book updated:", response.data);
          toast.success("Book updated successfully!");
        } else {
          const response = await api.post("/books", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          console.log("✅ Book with files uploaded:", response.data);
          toast.success("Book added successfully!");
        }
      } else {
        console.log("📝 Adding book without files...");
        // Use regular JSON API for text-only
        const bookData = {
          title: bookForm.title.trim(),
          author: bookForm.author.trim(),
          category: bookForm.category,
          description: bookForm.description ? bookForm.description.trim() : "",
          totalCopies: parseInt(bookForm.totalCopies) || 1,
          publishedYear: bookForm.publishedYear
            ? parseInt(bookForm.publishedYear)
            : undefined,
          isbn: bookForm.isbn ? bookForm.isbn.trim() : undefined,
        };

        await booksAPI.addBook(bookData);
        toast.success("Book added successfully!");
      }

      setShowAddModal(false);
      resetForm();
      fetchBooks();
    } catch (error) {
      console.error("❌ Save error:", error);
      console.error("❌ Error response:", error.response?.data);

      // Show detailed validation errors
      if (error.response?.data?.errors) {
        const errors = error.response.data.errors;
        console.error("🔍 Detailed validation errors:", errors);

        // Show each validation error
        Object.keys(errors).forEach((field) => {
          toast.error(`${field}: ${errors[field]}`);
        });
      } else {
        let errorMessage =
          error.response?.data?.message || "Failed to save book";
        toast.error(errorMessage);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleEditBook = (book) => {
    setBookForm({
      title: book.title,
      author: book.author,
      category: book.category,
      description: book.description || "",
      totalCopies: book.totalCopies,
      publishedYear: book.publishedYear || "",
      isbn: book.isbn || "",
      coverImage: null,
      pdfFile: null,
    });

    // Set existing cover image preview
    if (book.coverImage?.url) {
      setPreviewImages((prev) => ({
        ...prev,
        coverImage: `http://localhost:5000${book.coverImage.url}`,
      }));
    }

    setEditingBook(book);
    setShowAddModal(true);
  };

  const handleDeleteBook = async (bookId) => {
    if (window.confirm("Are you sure you want to delete this book?")) {
      try {
        await booksAPI.deleteBook(bookId);
        toast.success("Book deleted successfully!");
        fetchBooks();
      } catch (error) {
        toast.error("Failed to delete book");
        console.error("Delete error:", error);
      }
    }
  };

  const resetForm = () => {
    setBookForm({
      title: "",
      author: "",
      category: "",
      description: "",
      totalCopies: 1,
      publishedYear: "",
      isbn: "",
      coverImage: null,
      pdfFile: null,
    });
    setEditingBook(null);
    setFormErrors({});
    setPreviewImages({ coverImage: null });
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    resetForm();
  };

  const handleViewPdf = (book) => {
    if (book.pdfFile?.url) {
      window.open(`http://localhost:5000${book.pdfFile.url}`, "_blank");
    } else {
      toast.error("PDF not available for this book");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 relative">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex space-x-8">
          {["overview", "books", "users"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-2 px-1 border-b-2 font-medium text-sm capitalize ${
                activeTab === tab
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <Book className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-600">Total Books</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalBooks || books.length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-600">Total Users</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalUsers || users.length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <Book className="h-8 w-8 text-yellow-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-600">Borrowed Books</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalBorrowed || 0}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center">
              <Book className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-600">Available Books</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.availableBooks ||
                    books.filter((book) => book.availableCopies > 0).length}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Books Tab */}
      {activeTab === "books" && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {books.length === 0 ? (
            <div className="text-center py-12">
              <Book className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                No books
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Get started by adding a new book.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Cover
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Title
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Author
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Available
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Files
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {books.map((book) => (
                    <tr key={book._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="w-12 h-16 bg-gray-200 rounded flex items-center justify-center overflow-hidden">
                          {book.coverImage?.url ? (
                            <img
                              src={`http://localhost:5000${book.coverImage.url}`}
                              alt={book.title}
                              className="w-full h-full object-cover rounded"
                              crossOrigin="anonymous"
                              onLoad={() =>
                                console.log("✅ Image loaded successfully")
                              }
                              onError={(e) => {
                                console.error(
                                  "❌ Failed to load image:",
                                  e.target.src
                                );
                                e.target.style.display = "none";
                                // Show fallback icon
                                const fallback =
                                  e.target.parentNode.querySelector(
                                    ".fallback-icon"
                                  );
                                if (fallback) fallback.style.display = "block";
                              }}
                            />
                          ) : null}
                          <Book
                            className={`h-6 w-6 text-gray-400 fallback-icon ${
                              book.coverImage?.url ? "hidden" : "block"
                            }`}
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900 max-w-xs truncate">
                        {book.title}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-500 max-w-xs truncate">
                        {book.author}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                        {book.category}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${
                            (book.availableCopies || 0) > 0
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {book.availableCopies || 0}/{book.totalCopies || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex space-x-1">
                          {book.coverImage && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                              <Image className="h-3 w-3 mr-1" />
                              IMG
                            </span>
                          )}
                          {book.pdfFile && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                              <FileText className="h-3 w-3 mr-1" />
                              PDF
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          {book.pdfFile && (
                            <button
                              onClick={() => handleViewPdf(book)}
                              className="text-green-600 hover:text-green-900 p-1 rounded hover:bg-green-50"
                              title="View PDF"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleEditBook(book)}
                            className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50"
                            title="Edit Book"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteBook(book._id)}
                            className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50"
                            title="Delete Book"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Users Tab */}
      {activeTab === "users" && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {users.length === 0 ? (
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                No users found
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Users will appear here when they register.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Joined
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.map((user) => (
                    <tr key={user._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                        {user.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                        {user.email}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            user.role === "admin"
                              ? "bg-purple-100 text-purple-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {user.role || "user"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            user.isActive
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {user.isActive ? "Active" : "Blocked"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-500 text-sm">
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString()
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Floating Action Button */}
      {activeTab === "books" && (
        <button
          onClick={() => setShowAddModal(true)}
          className="fixed bottom-6 right-6 bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition-all duration-300 transform hover:scale-110 z-50"
          title="Add New Book"
        >
          <Plus className="h-6 w-6" />
        </button>
      )}

      {/* Add/Edit Book Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">
                {editingBook ? "Edit Book" : "Add New Book"}
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600"
                disabled={uploading}
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleAddBook} className="p-6 space-y-4">
              {/* Cover Image Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cover Image
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:border-gray-400">
                  <div className="space-y-1 text-center">
                    {previewImages.coverImage ? (
                      <div className="relative">
                        <img
                         src={`${previewImages.coverImage}`}
                          alt="Cover preview"
                          className="mx-auto h-full w-40 object-cover rounded"
                        />
                        <button
                          type="button"
                          onClick={() => handleFileChange("coverImage", null)}
                          className="absolute -top-2 -right-2 bg-blue-500 text-white rounded-xl p-1 hover:bg-blue-600"
                        >
                          Upload new Image
                        </button>
                      </div>
                    ) : (
                      <div>
                        <Upload className="mx-auto h-12 w-12 text-gray-400" />
                        <div className="flex text-sm text-gray-600">
                          <label
                            htmlFor="cover-image"
                            className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500"
                          >
                            <span>Upload cover image</span>
                            <input
                              id="cover-image"
                              type="file"
                              className="sr-only"
                              accept="image/*"
                              onChange={(e) =>
                                handleFileChange(
                                  "coverImage",
                                  e.target.files[0]
                                )
                              }
                            />
                          </label>
                          <p className="pl-1">or drag and drop</p>
                        </div>
                        <p className="text-xs text-gray-500">
                          PNG, JPG, GIF up to 5MB
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                {formErrors.coverImage && (
                  <p className="text-red-500 text-xs mt-1">
                    {formErrors.coverImage}
                  </p>
                )}
              </div>

              {/* PDF Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  PDF File
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:border-gray-400">
                  <div className="space-y-1 text-center">
                    {bookForm.pdfFile ? (
                      <div className="flex items-center space-x-2">
                        <FileText className="h-8 w-8 text-red-500" />
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {bookForm.pdfFile.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {(bookForm.pdfFile.size / 1024 / 1024).toFixed(2)}{" "}
                            MB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleFileChange("pdfFile", null)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div>
                        <FileText className="mx-auto h-12 w-12 text-gray-400" />
                        <div className="flex text-sm text-gray-600">
                          <label
                            htmlFor="pdf-file"
                            className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500"
                          >
                            <span>Upload PDF file</span>
                            <input
                              id="pdf-file"
                              type="file"
                              className="sr-only"
                              accept=".pdf"
                              onChange={(e) =>
                                handleFileChange("pdfFile", e.target.files[0])
                              }
                            />
                          </label>
                          <p className="pl-1">or drag and drop</p>
                        </div>
                        <p className="text-xs text-gray-500">PDF up to 50MB</p>
                      </div>
                    )}
                  </div>
                </div>
                {formErrors.pdfFile && (
                  <p className="text-red-500 text-xs mt-1">
                    {formErrors.pdfFile}
                  </p>
                )}
              </div>

              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={bookForm.title}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, title: e.target.value })
                  }
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    formErrors.title ? "border-red-500" : "border-gray-300"
                  }`}
                  placeholder="Enter book title"
                />
                {formErrors.title && (
                  <p className="text-red-500 text-xs mt-1">
                    {formErrors.title}
                  </p>
                )}
              </div>

              {/* Author */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Author *
                </label>
                <input
                  type="text"
                  value={bookForm.author}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, author: e.target.value })
                  }
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    formErrors.author ? "border-red-500" : "border-gray-300"
                  }`}
                  placeholder="Enter author name"
                />
                {formErrors.author && (
                  <p className="text-red-500 text-xs mt-1">
                    {formErrors.author}
                  </p>
                )}
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category *
                </label>
                <select
                  value={bookForm.category}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, category: e.target.value })
                  }
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    formErrors.category ? "border-red-500" : "border-gray-300"
                  }`}
                >
                  <option value="">Select Category</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                {formErrors.category && (
                  <p className="text-red-500 text-xs mt-1">
                    {formErrors.category}
                  </p>
                )}
              </div>

              {/* ISBN */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ISBN
                </label>
                <input
                  type="text"
                  value={bookForm.isbn}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, isbn: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter ISBN (optional)"
                />
              </div>

              {/* Total Copies and Published Year */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Total Copies *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={bookForm.totalCopies}
                    onChange={(e) =>
                      setBookForm({
                        ...bookForm,
                        totalCopies: parseInt(e.target.value) || 1,
                      })
                    }
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      formErrors.totalCopies
                        ? "border-red-500"
                        : "border-gray-300"
                    }`}
                  />
                  {formErrors.totalCopies && (
                    <p className="text-red-500 text-xs mt-1">
                      {formErrors.totalCopies}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Published Year
                  </label>
                  <input
                    type="number"
                    min="1000"
                    max={new Date().getFullYear()}
                    value={bookForm.publishedYear}
                    onChange={(e) =>
                      setBookForm({
                        ...bookForm,
                        publishedYear: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Year"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={bookForm.description}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, description: e.target.value })
                  }
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter book description"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  disabled={uploading}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      {editingBook ? "Update Book" : "Add Book"}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={uploading}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
