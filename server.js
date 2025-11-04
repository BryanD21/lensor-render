const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Configuración de multer para subida de archivos
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadsDir = path.join(__dirname, 'public', 'files');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: function (req, file, cb) {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos PDF'), false);
    }
  }
});

// Base de datos en memoria (en producción usarías una base de datos real)
let orders = [];
let nextId = 1;

// Rutas de la API
app.get('/api/orders', (req, res) => {
  res.json(orders);
});

app.post('/api/upload', upload.single('pdfFile'), (req, res) => {
  try {
    const { orderName, orderDate, orderPriority, hasPurchaseOrder, purchaseOrderContent } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ message: 'No se ha subido ningún archivo PDF' });
    }

    const newOrder = {
      id: nextId++,
      name: orderName,
      date: orderDate,
      uploadDate: new Date().toISOString().split('T')[0],
      status: 'pendiente',
      priority: orderPriority,
      fileName: req.file.filename,
      originalFileName: req.file.originalname,
      hasPurchaseOrder: hasPurchaseOrder === 'true',
      purchaseOrderContent: purchaseOrderContent || ''
    };

    orders.push(newOrder);
    
    res.json({ 
      message: 'Orden subida correctamente',
      order: newOrder
    });
  } catch (error) {
    res.status(500).json({ message: 'Error al subir la orden: ' + error.message });
  }
});

app.patch('/api/orders/:id', (req, res) => {
  const orderId = parseInt(req.params.id);
  const updates = req.body;
  
  const orderIndex = orders.findIndex(order => order.id === orderId);
  
  if (orderIndex === -1) {
    return res.status(404).json({ message: 'Orden no encontrada' });
  }

  // Actualizar la orden
  orders[orderIndex] = { ...orders[orderIndex], ...updates };
  
  res.json({ 
    message: 'Orden actualizada correctamente',
    order: orders[orderIndex]
  });
});

app.delete('/api/orders/:id', (req, res) => {
  const orderId = parseInt(req.params.id);
  
  const orderIndex = orders.findIndex(order => order.id === orderId);
  
  if (orderIndex === -1) {
    return res.status(404).json({ message: 'Orden no encontrada' });
  }

  // Eliminar archivo físico si existe
  const order = orders[orderIndex];
  const filePath = path.join(__dirname, 'public', 'files', order.fileName);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  orders.splice(orderIndex, 1);
  
  res.json({ message: 'Orden eliminada correctamente' });
});

app.get('/api/files/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(__dirname, 'public', 'files', filename);
  
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ message: 'Archivo no encontrado' });
  }
});

app.get('/api/download/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(__dirname, 'public', 'files', filename);
  
  if (fs.existsSync(filePath)) {
    const order = orders.find(o => o.fileName === filename);
    const originalName = order ? order.originalFileName : filename;
    
    res.download(filePath, originalName);
  } else {
    res.status(404).json({ message: 'Archivo no encontrado' });
  }
});

// Ruta para servir el frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor LENSOR corriendo en puerto ${PORT}`);
  console.log(`Frontend disponible en: http://localhost:${PORT}`);
});