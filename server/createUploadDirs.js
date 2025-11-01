const fs = require('fs-extra');
const path = require('path');

const createDirectories = () => {
  const uploadDir = path.join(__dirname, 'uploads');
  const coversDir = path.join(uploadDir, 'covers');
  const booksDir = path.join(uploadDir, 'books');

  fs.ensureDirSync(coversDir);
  fs.ensureDirSync(booksDir);

  console.log('✅ Upload directories created:');
  console.log('  - Main uploads:', uploadDir);
  console.log('  - Covers:', coversDir);
  console.log('  - Books:', booksDir);
};

createDirectories();
